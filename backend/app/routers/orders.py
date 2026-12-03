from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from .. import models, schemas
from ..database import get_db
from ..seed import seed_initial_data
from ..websocket import ws_manager

router = APIRouter(tags=["Orders"])

# Việt Nam UTC+7, không có giờ mùa hè -> dùng offset cố định (khỏi cần cài tzdata trên Windows)
VN_TZ = timezone(timedelta(hours=7))


def _today_vn():
    return datetime.now(VN_TZ).date()


def _generate_order_code(db: Session) -> str:
    today = _today_vn()
    count_today = (
        db.scalar(
            select(func.count(models.Order.id)).where(models.Order.order_date == today)
        )
        or 0
    )
    return f"A{count_today + 1:03d}"


@router.get("/api/menu", response_model=list[schemas.CategoryWithProducts])
def get_full_menu(db: Session = Depends(get_db)):
    stmt = (
        select(models.Category)
        .options(
            selectinload(models.Category.products).selectinload(models.Product.sizes),
            selectinload(models.Category.toppings),
        )
        .order_by(models.Category.sort_order.asc())
    )
    categories = db.scalars(stmt).all()
    if not categories:
        seed_initial_data(db)
        categories = db.scalars(stmt).all()
    return categories


@router.post("/api/orders", response_model=schemas.OrderOut)
async def create_order(payload: schemas.OrderCreate, db: Session = Depends(get_db)):
    subtotal = 0
    order_items_to_create: list[models.OrderItem] = []

    for item_in in payload.items:
        product = db.scalar(
            select(models.Product)
            .options(selectinload(models.Product.sizes))
            .where(models.Product.id == item_in.product_id)
        )
        if not product:
            raise HTTPException(
                status_code=404, detail=f"Không tìm thấy món ID={item_in.product_id}"
            )

        size_obj = next((s for s in product.sizes if s.size_name == item_in.size), None)
        if not size_obj:
            raise HTTPException(
                status_code=400,
                detail=f"Món {product.name} không có size {item_in.size}",
            )

        toppings = []
        if item_in.customization.topping_ids:
            toppings = db.scalars(
                select(models.Topping).where(
                    models.Topping.id.in_(item_in.customization.topping_ids)
                )
            ).all()

        topping_total = sum(t.price for t in toppings)
        unit_price = size_obj.price + topping_total
        subtotal += unit_price * item_in.quantity

        order_items_to_create.append(
            models.OrderItem(
                product_id=product.id,
                product_name=product.name,
                size=size_obj.size_name,
                quantity=item_in.quantity,
                unit_price=unit_price,
                customization={
                    "sugar": f"{item_in.customization.sugar}%",
                    "ice": f"{item_in.customization.ice}%",
                    "toppings": [
                        {"id": t.id, "name": t.name, "price": t.price} for t in toppings
                    ],
                },
                note=item_in.note,
            )
        )

    order = models.Order(
        order_code=_generate_order_code(db),
        order_date=_today_vn(),
        user_id=None,
        customer_name=payload.customer_name,
        customer_phone=payload.customer_phone,
        order_type=payload.order_type.value,
        kiosk_id=payload.kiosk_id or "Quầy Takeaway #1",
        status=schemas.OrderStatus.pending.value,
        payment_method=payload.payment_method.value,
        payment_status=(
            schemas.PaymentStatus.paid.value
            if payload.payment_method != schemas.PaymentMethod.cash
            else schemas.PaymentStatus.unpaid.value
        ),
        subtotal=subtotal,
        discount_amount=0,
        total_price=subtotal,
        pickup_time=payload.pickup_time,
        note=payload.note,
    )
    db.add(order)
    db.flush()

    for oi in order_items_to_create:
        oi.order_id = order.id
        db.add(oi)

    db.add(
        models.OrderStatusLog(
            order_id=order.id, status=schemas.OrderStatus.pending.value
        )
    )
    db.commit()

    created = db.scalar(
        select(models.Order)
        .options(selectinload(models.Order.items))
        .where(models.Order.id == order.id)
    )
    order_out = schemas.OrderOut.model_validate(created)
    await ws_manager.notify_order_created(order_out)
    return order_out


@router.get("/api/orders", response_model=list[schemas.OrderOut])
def list_orders(db: Session = Depends(get_db)):
    stmt = (
        select(models.Order)
        .options(selectinload(models.Order.items))
        .order_by(models.Order.created_at.desc())
    )
    return db.scalars(stmt).all()


@router.patch("/api/orders/{order_id}/status", response_model=schemas.OrderOut)
async def update_order_status(
    order_id: int,
    payload: schemas.OrderStatusUpdate,
    db: Session = Depends(get_db),
):
    order = db.scalar(
        select(models.Order)
        .options(selectinload(models.Order.items))
        .where(models.Order.id == order_id)
    )
    if not order:
        raise HTTPException(status_code=404, detail="Không tìm thấy đơn hàng")

    order.status = payload.status.value
    if payload.status == schemas.OrderStatus.completed:
        order.payment_status = schemas.PaymentStatus.paid.value

    db.add(models.OrderStatusLog(order_id=order.id, status=payload.status.value))
    db.commit()
    db.refresh(order)

    order_out = schemas.OrderOut.model_validate(order)
    await ws_manager.notify_order_status_changed(order_out)
    return order_out


@router.websocket("/ws/admin")
async def websocket_admin(websocket: WebSocket):
    await ws_manager.connect_admin(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect_admin(websocket)


@router.websocket("/ws/order/{order_code}")
async def websocket_order(websocket: WebSocket, order_code: str):
    await ws_manager.connect_order(order_code, websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect_order(order_code, websocket)
