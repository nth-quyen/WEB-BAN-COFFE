from __future__ import annotations

from datetime import date, datetime, timezone
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------
class Role(str, Enum):
    customer = "customer"
    admin = "admin"


class OrderType(str, Enum):
    online = "online"
    kiosk = "kiosk"


class OrderStatus(str, Enum):
    pending = "pending"
    preparing = "preparing"
    ready = "ready"
    completed = "completed"
    cancelled = "cancelled"


class PaymentMethod(str, Enum):
    cash = "cash"
    momo = "momo"
    vnpay = "vnpay"
    bank = "bank"


class PaymentStatus(str, Enum):
    unpaid = "unpaid"
    paid = "paid"
    refunded = "refunded"


class ORMBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)


def _as_utc(v):
    """SQLite trả datetime 'naive' (không có múi giờ) nhưng giá trị thực là UTC.
    Gắn tzinfo=UTC để JSON ra dạng '...Z' -> trình duyệt đổi đúng sang giờ Việt Nam."""
    if isinstance(v, datetime) and v.tzinfo is None:
        return v.replace(tzinfo=timezone.utc)
    return v


# ---------------------------------------------------------------------------
# User
# ---------------------------------------------------------------------------
PHONE_PATTERN = r"^(0|\+84)\d{9,10}$"


class UserCreate(BaseModel):
    phone: str = Field(pattern=PHONE_PATTERN)
    password: str = Field(min_length=6, max_length=64)
    full_name: str = Field(min_length=1, max_length=100)


class UserLogin(BaseModel):
    phone: str
    password: str


class UserOut(ORMBase):
    id: int
    phone: str
    full_name: str
    role: Role
    points: int
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---------------------------------------------------------------------------
# Menu
# ---------------------------------------------------------------------------
class ToppingBase(BaseModel):
    name: str = Field(max_length=100)
    price: int = Field(ge=0)
    is_active: bool = True


class ToppingCreate(ToppingBase):
    category_ids: list[int] = []


class ToppingOut(ORMBase, ToppingBase):
    id: int


class ProductSizeBase(BaseModel):
    size_name: str = Field(max_length=20)
    price: int = Field(ge=0)


class ProductSizeCreate(ProductSizeBase):
    pass


class ProductSizeOut(ORMBase, ProductSizeBase):
    id: int


class ProductBase(BaseModel):
    category_id: int
    name: str = Field(max_length=150)
    description: Optional[str] = None
    image_url: Optional[str] = None
    is_active: bool = True
    sort_order: int = 0


class ProductCreate(ProductBase):
    sizes: list[ProductSizeCreate] = Field(min_length=1)


class ProductUpdate(BaseModel):
    category_id: Optional[int] = None
    name: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


class ProductOut(ORMBase, ProductBase):
    id: int
    sizes: list[ProductSizeOut] = []


class CategoryCreate(BaseModel):
    name: str = Field(max_length=100)
    sort_order: int = 0


class CategoryOut(ORMBase):
    id: int
    name: str
    sort_order: int


class CategoryWithProducts(CategoryOut):
    """Dùng cho trang menu: 1 request lấy hết danh mục + món + topping."""

    products: list[ProductOut] = []
    toppings: list[ToppingOut] = []


# ---------------------------------------------------------------------------
# Order — INPUT từ client
# Client CHỈ gửi id + lựa chọn. Giá do server tự tính từ DB (không tin giá từ client).
# ---------------------------------------------------------------------------
class CustomizationIn(BaseModel):
    ice: int = Field(default=100, description="% đá: 0/30/50/70/100")
    sugar: int = Field(default=100, description="% đường: 0/30/50/70/100")
    topping_ids: list[int] = []


class OrderItemCreate(BaseModel):
    product_id: int
    size: str
    quantity: int = Field(default=1, ge=1, le=50)
    customization: CustomizationIn = CustomizationIn()
    note: Optional[str] = Field(default=None, max_length=255)


class OrderCreate(BaseModel):
    order_type: OrderType
    customer_name: str = Field(min_length=1, max_length=100)
    customer_phone: Optional[str] = Field(default=None, pattern=PHONE_PATTERN)
    kiosk_id: Optional[str] = None
    payment_method: PaymentMethod = PaymentMethod.cash
    pickup_time: Optional[datetime] = None
    note: Optional[str] = None
    voucher_code: Optional[str] = None
    items: list[OrderItemCreate] = Field(min_length=1)

    @field_validator("customer_phone")
    @classmethod
    def phone_required_for_online(cls, v, info):
        if info.data.get("order_type") == OrderType.online and not v:
            raise ValueError("Đơn online cần số điện thoại")
        return v


# ---------------------------------------------------------------------------
# Order — OUTPUT
# ---------------------------------------------------------------------------
class OrderItemOut(ORMBase):
    id: int
    product_id: Optional[int]
    product_name: str
    size: str
    quantity: int
    unit_price: int
    customization: Optional[dict] = None
    note: Optional[str] = None


class OrderStatusLogOut(ORMBase):
    status: OrderStatus
    changed_at: datetime

    @field_validator("changed_at", mode="after")
    @classmethod
    def _changed_at_utc(cls, v):
        return _as_utc(v)


class OrderOut(ORMBase):
    id: int
    order_code: str
    order_date: date
    user_id: Optional[int]
    customer_name: str
    customer_phone: Optional[str]
    order_type: OrderType
    kiosk_id: Optional[str]
    status: OrderStatus
    payment_method: PaymentMethod
    payment_status: PaymentStatus
    subtotal: int
    discount_amount: int
    total_price: int
    pickup_time: Optional[datetime]
    note: Optional[str]
    created_at: datetime
    updated_at: datetime
    items: list[OrderItemOut] = []

    @field_validator("created_at", "updated_at", "pickup_time", mode="after")
    @classmethod
    def _datetimes_utc(cls, v):
        return _as_utc(v)


class OrderDetailOut(OrderOut):
    status_logs: list[OrderStatusLogOut] = []


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class PaymentStatusUpdate(BaseModel):
    payment_status: PaymentStatus


# ---------------------------------------------------------------------------
# WebSocket
# ---------------------------------------------------------------------------
class WSEventType(str, Enum):
    order_created = "order_created"  # -> /ws/admin
    order_status_changed = "order_status_changed"  # -> /ws/admin + /ws/order/{code}


class WSMessage(BaseModel):
    event: WSEventType
    order: OrderOut
