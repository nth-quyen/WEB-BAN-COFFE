from sqlalchemy import select
from sqlalchemy.orm import Session
from . import models


def seed_initial_data(db: Session):
    if db.scalar(select(models.Category)):
        return

    pearl = models.Topping(name="Trân châu trắng", price=10000)
    peach = models.Topping(name="Đào miếng", price=10000)
    coffee_jelly = models.Topping(name="Thạch cà phê", price=10000)
    cheese = models.Topping(name="Kem phô mai Macchiato", price=12000)
    db.add_all([pearl, peach, coffee_jelly, cheese])
    db.flush()

    cat_new = models.Category(name="Món Mới", sort_order=1, toppings=[pearl, peach, cheese])
    cat_coffee = models.Category(name="Cà Phê", sort_order=2, toppings=[coffee_jelly, cheese])
    cat_tea = models.Category(name="Trà & Trà Sữa", sort_order=3, toppings=[pearl, peach, cheese])
    cat_cake = models.Category(name="Bánh Ngọt", sort_order=4, toppings=[])
    db.add_all([cat_new, cat_coffee, cat_tea, cat_cake])
    db.flush()

    items = [
        (cat_new.id, "Shan Xanh Quýt Cam", "Trà Shan Tuyết kết hợp quýt cam tươi thanh mát.", [("S", 55000), ("M", 65000), ("L", 75000)]),
        (cat_new.id, "Shan Xanh Vải Hibiscus", "Hương vải ngọt dịu hòa quyện trà hoa Hibiscus.", [("S", 55000), ("M", 65000), ("L", 75000)]),
        (cat_coffee.id, "Bạc Xỉu Đá", "Cà phê phin truyền thống hòa quyện sữa đặc béo ngậy.", [("S", 29000), ("M", 39000), ("L", 45000)]),
        (cat_coffee.id, "Phê Sữa Đá", "Đậm đà hương vị cà phê Robusta rang mộc.", [("S", 29000), ("M", 39000), ("L", 45000)]),
        (cat_tea.id, "Trà Đào Cam Sả", "Miếng đào giòn rụm cùng hương sả thơm lừng.", [("S", 45000), ("M", 55000), ("L", 65000)]),
        (cat_tea.id, "Trà Sữa Oolong Nướng", "Trà Oolong rang đậm vị kết hợp trân châu trắng.", [("S", 45000), ("M", 55000), ("L", 65000)]),
        (cat_cake.id, "Croissant Trứng Muối", "Bánh sừng bò ngàn lớp nhân sốt trứng muối.", [("Standard", 39000)]),
    ]

    for idx, (cat_id, name, desc, sizes) in enumerate(items, start=1):
        product = models.Product(
            category_id=cat_id,
            name=name,
            description=desc,
            image_url=None,
            sort_order=idx,
        )
        db.add(product)
        db.flush()

        for size_name, price in sizes:
            db.add(models.ProductSize(product_id=product.id, size_name=size_name, price=price))

    db.commit()