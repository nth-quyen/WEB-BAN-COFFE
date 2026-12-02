from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/admin", tags=["Menu Management"])


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    sort_order: Optional[int] = None


class ProductSizeUpdate(BaseModel):
    size_name: Optional[str] = Field(default=None, max_length=20)
    price: Optional[int] = Field(default=None, ge=0)


class ToppingUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    price: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


# Quản lý danh mục
@router.post("/categories", response_model=schemas.CategoryOut)
def create_category(payload: schemas.CategoryCreate, db: Session = Depends(get_db)):
    cat = models.Category(**payload.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/categories/{category_id}", response_model=schemas.CategoryOut)
def update_category(
    category_id: int, payload: CategoryUpdate, db: Session = Depends(get_db)
):
    cat = db.get(models.Category, category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Không tìm thấy danh mục")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(cat, k, v)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/categories/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db)):
    cat = db.get(models.Category, category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Không tìm thấy danh mục")
    db.delete(cat)
    db.commit()
    return {"deleted": True}


# Quản lý sản phẩm
@router.post("/products", response_model=schemas.ProductOut)
def create_product(payload: schemas.ProductCreate, db: Session = Depends(get_db)):
    if not db.get(models.Category, payload.category_id):
        raise HTTPException(status_code=404, detail="Danh mục không tồn tại")

    product = models.Product(**payload.model_dump(exclude={"sizes"}))
    db.add(product)
    db.flush()

    for s in payload.sizes:
        db.add(models.ProductSize(product_id=product.id, **s.model_dump()))

    db.commit()
    return db.scalar(
        select(models.Product)
        .options(selectinload(models.Product.sizes))
        .where(models.Product.id == product.id)
    )


@router.put("/products/{product_id}", response_model=schemas.ProductOut)
def update_product(
    product_id: int, payload: schemas.ProductUpdate, db: Session = Depends(get_db)
):
    product = db.scalar(
        select(models.Product)
        .options(selectinload(models.Product.sizes))
        .where(models.Product.id == product_id)
    )
    if not product:
        raise HTTPException(status_code=404, detail="Không tìm thấy món")

    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(product, k, v)
    db.commit()
    db.refresh(product)
    return product


@router.delete("/products/{product_id}")
def delete_product(product_id: int, db: Session = Depends(get_db)):
    product = db.get(models.Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Không tìm thấy món")
    db.delete(product)
    db.commit()
    return {"deleted": True}


# Quản lý size
@router.post("/products/{product_id}/sizes", response_model=schemas.ProductSizeOut)
def add_product_size(
    product_id: int, payload: schemas.ProductSizeCreate, db: Session = Depends(get_db)
):
    if not db.get(models.Product, product_id):
        raise HTTPException(status_code=404, detail="Không tìm thấy món")
    size = models.ProductSize(product_id=product_id, **payload.model_dump())
    db.add(size)
    db.commit()
    db.refresh(size)
    return size


@router.put("/sizes/{size_id}", response_model=schemas.ProductSizeOut)
def update_product_size(
    size_id: int, payload: ProductSizeUpdate, db: Session = Depends(get_db)
):
    size = db.get(models.ProductSize, size_id)
    if not size:
        raise HTTPException(status_code=404, detail="Không tìm thấy size")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(size, k, v)
    db.commit()
    db.refresh(size)
    return size


@router.delete("/sizes/{size_id}")
def delete_product_size(size_id: int, db: Session = Depends(get_db)):
    size = db.get(models.ProductSize, size_id)
    if not size:
        raise HTTPException(status_code=404, detail="Không tìm thấy size")
    db.delete(size)
    db.commit()
    return {"deleted": True}


# Quản lý topping
@router.post("/toppings", response_model=schemas.ToppingOut)
def create_topping(payload: schemas.ToppingCreate, db: Session = Depends(get_db)):
    topping = models.Topping(
        name=payload.name, price=payload.price, is_active=payload.is_active
    )
    db.add(topping)
    db.flush()
    for cid in payload.category_ids:
        if db.get(models.Category, cid):
            db.add(models.CategoryTopping(category_id=cid, topping_id=topping.id))
    db.commit()
    db.refresh(topping)
    return topping


@router.put("/toppings/{topping_id}", response_model=schemas.ToppingOut)
def update_topping(
    topping_id: int, payload: ToppingUpdate, db: Session = Depends(get_db)
):
    topping = db.get(models.Topping, topping_id)
    if not topping:
        raise HTTPException(status_code=404, detail="Không tìm thấy topping")
    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(topping, k, v)
    db.commit()
    db.refresh(topping)
    return topping


@router.delete("/toppings/{topping_id}")
def delete_topping(topping_id: int, db: Session = Depends(get_db)):
    topping = db.get(models.Topping, topping_id)
    if not topping:
        raise HTTPException(status_code=404, detail="Không tìm thấy topping")
    db.delete(topping)
    db.commit()
    return {"deleted": True}