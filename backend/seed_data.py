"""Insert sample coffee menu data into the local SQLite database.

Run from the backend directory with: python seed_data.py
Safe to run repeatedly: existing categories/products/sizes are reused.
"""

from sqlalchemy import select

from app.database import Base, SessionLocal, engine
from app.models import Category, Product, ProductSize


SAMPLE_MENU = {
    "name": "Cà phê",
    "sort_order": 1,
    "products": [
        {
            "name": "Cà phê đen",
            "description": "Cà phê đen đậm đà.",
            "sizes": [("S", 20000), ("M", 25000), ("L", 30000)],
        },
        {
            "name": "Cà phê sữa",
            "description": "Cà phê đậm đà kết hợp sữa đặc.",
            "sizes": [("S", 25000), ("M", 30000), ("L", 35000)],
        },
        {
            "name": "Bạc xỉu",
            "description": "Cà phê sữa nhẹ, thơm béo.",
            "sizes": [("S", 28000), ("M", 33000), ("L", 38000)],
        },
        {
            "name": "Latte cà phê",
            "description": "Cà phê espresso kết hợp sữa tươi.",
            "sizes": [("S", 35000), ("M", 40000), ("L", 45000)],
        },
        {
            "name": "Cà phê dừa",
            "description": "Cà phê thơm béo kết hợp vị dừa.",
            "sizes": [("S", 35000), ("M", 40000), ("L", 45000)],
        },
        {
            "name": "Cà phê muối",
            "description": "Cà phê đậm vị cùng lớp kem muối béo mặn.",
            "sizes": [("S", 35000), ("M", 40000), ("L", 45000)],
        },
        {
            "name": "Cà phê trứng",
            "description": "Cà phê đậm đà phủ kem trứng béo mịn.",
            "sizes": [("S", 35000), ("M", 40000), ("L", 45000)],
        },
    ],
}


def seed() -> None:
    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        category = db.scalar(
            select(Category).where(Category.name == SAMPLE_MENU["name"])
        )
        if category is None:
            category = Category(
                name=SAMPLE_MENU["name"],
                sort_order=SAMPLE_MENU["sort_order"],
            )
            db.add(category)
            db.flush()

        for product_data in SAMPLE_MENU["products"]:
            product = db.scalar(
                select(Product).where(
                    Product.category_id == category.id,
                    Product.name == product_data["name"],
                )
            )
            if product is None:
                product = Product(
                    category_id=category.id,
                    name=product_data["name"],
                    description=product_data["description"],
                    is_active=True,
                )
                db.add(product)
                db.flush()

            for size_name, price in product_data["sizes"]:
                size_exists = db.scalar(
                    select(ProductSize.id).where(
                        ProductSize.product_id == product.id,
                        ProductSize.size_name == size_name,
                    )
                )
                if size_exists is None:
                    db.add(
                        ProductSize(
                            product_id=product.id,
                            size_name=size_name,
                            price=price,
                        )
                    )

        db.commit()

    print("Đã thêm dữ liệu mẫu: 7 món cà phê và các kích cỡ.")


if __name__ == "__main__":
    seed()
