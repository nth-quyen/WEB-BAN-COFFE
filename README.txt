### 1. Quản lý người dùng
**`users`**
* **`id`** (PK)
* **`phone`** (String, UNIQUE) - Dùng SĐT làm tài khoản gốc.
* **`password_hash`** (String)
* **`full_name`** (String)
* **`role`** (String) - `'customer' | 'admin'`
* **`points`** (Integer) - Điểm tích lũy (TCH point).
* **`created_at`** (DateTime)

### 2. Quản lý Menu
**`categories`**
* **`id`** (PK)
* **`name`** (String)
* **`sort_order`** (Integer) - Để admin sắp xếp danh mục (VD: Trái cây lên trước Cà phê).

**`products`**
* **`id`** (PK)
* **`category_id`** (FK -> categories.id)
* **`name`** (String)
* **`description`** (Text)
* **`image_url`** (String)
* **`is_active`** (Boolean) - Bật/tắt khi hết hàng.
* **`sort_order`** (Integer)

**`product_sizes`** *(Bỏ base_price, lưu giá thẳng vào đây để không nhầm lẫn)*
* **`id`** (PK)
* **`product_id`** (FK -> products.id)
* **`size_name`** (String) - VD: 'S', 'M', 'L'. (Bánh ngọt chỉ có 1 dòng size 'Standard').
* **`price`** (Integer) - Giá đầy đủ của size đó.

**`toppings`**
* **`id`** (PK)
* **`name`** (String)
* **`price`** (Integer)
* **`is_active`** (Boolean)

**`category_toppings`** *(Tránh việc Bánh ngọt lại có tùy chọn thêm Trân châu)*
* **`category_id`** (FK) + **`topping_id`** (FK) -> Primary Key kép.

### 3. Đặt hàng 
**`orders`**
* **`id`** (PK)
* **`order_code`** (String) - Mã gọi đồ ngắn gọn (VD: A023, B012, reset theo ngày).
* **`order_date`** (Date) - Ngày đặt hàng.
* **`kiosk_id`** (String, NULLABLE) - Dùng khi khách đặt tại Kiosk cụ thể.
* **`voucher_code`** (String, NULLABLE) - Mã giảm giá nếu có.
* **`user_id`** (FK -> users.id, NULLABLE) - Null nếu là khách vãng lai mua tại Kiosk.
* **`customer_name`** (String) - Snapshot để lỡ user đổi tên thì bill cũ không đổi.
* **`customer_phone`** (String, NULLABLE) - Khách kiosk không bắt buộc có SĐT.
* **`order_type`** (String) - `'online' | 'kiosk'`
* **`status`** (String) - `'pending' -> 'preparing' -> 'ready' -> 'completed' -> 'cancelled'`
* **`payment_method`** (String) - `'cash' | 'momo' | 'vnpay'`
* **`payment_status`** (String) - `'unpaid' | 'paid'`
* **`subtotal`** (Integer), **`discount_amount`** (Integer), **`total_price`** (Integer)
* **`pickup_time`** (DateTime, NULLABLE) - Dành cho dân văn phòng đặt trước.
* **`note`** (Text)
* **`created_at`**, **`updated_at`** (DateTime)

**`order_items`**
* **`id`** (PK)
* **`order_id`** (FK -> orders.id)
* **`product_id`** (FK -> products.id)
* **`product_name`** (String) - Snapshot tên món phòng khi admin xóa/sửa.
* **`size`** (String)
* **`quantity`** (Integer)
* **`unit_price`** (Integer)
* **`customization`** (JSON) - Lưu cấu trúc: `{"sugar": 50, "ice": 50, "toppings": [{"id":1, "name":"Trân châu", "price":10000}]}`.
* **`note`** (Text) - Ghi chú riêng cho ly này (VD: Ít ngọt).

**`order_status_logs`** *(Lưu vết debug và đo thời gian làm đồ)*
* **`id`** (PK)
* **`order_id`** (FK)
* **`status`** (String)
* **`changed_at`** (DateTime)
* **`changed_by`** (FK -> users.id, NULLABLE)
