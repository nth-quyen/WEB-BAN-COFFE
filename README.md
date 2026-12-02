
## 1. Công nghệ sử dụng
- **Backend:** Python, FastAPI, SQLAlchemy, SQLite, WebSocket
- **Frontend:** React, Vite, CSS thuần

## 2. Cấu trúc thư mục

```text
ttcs/
├── backend/
│   ├── app/
│   │   ├── routers/
│   │   │   ├── menu.py        # API thêm, sửa, xóa menu
│   │   │   └── orders.py      # API đặt đơn, đổi trạng thái & WebSocket
│   │   ├── database.py        # Kết nối SQLite (coffee.db)
│   │   ├── main.py            # File chạy chính FastAPI, cấu hình CORS
│   │   ├── models.py          # Khai báo các bảng DB
│   │   ├── schemas.py         # Kiểm tra dữ liệu đầu vào/ra của API
│   │   ├── seed.py            # Thêm dữ liệu menu mẫu khi DB trống
│   │   └── websocket.py       # Quản lý kết nối WebSocket
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── HomePage.jsx         # Trang đặt món & theo dõi đơn của khách
    │   │   └── KioskDashboard.jsx   # Màn hình nhận đơn của quầy pha chế
    │   ├── App.css
    │   ├── App.jsx                  # Chia route trang khách (/) và quầy (/kiosk)
    │   ├── index.css
    │   └── main.jsx
    └── package.json
```

## 3. Cơ sở dữ liệu

### Quản lý menu
- `categories`: Danh mục món (`id`, `name`, `sort_order`).
- `products`: Thông tin món (`id`, `category_id`, `name`, `description`, `image_url`, `is_active`, `sort_order`).
- `product_sizes`: Giá bán theo từng size S, M, L (`id`, `product_id`, `size_name`, `price`). Riêng bánh ngọt dùng size `Standard`.
- `toppings`: Danh sách topping và giá (`id`, `name`, `price`, `is_active`).
- `category_toppings`: Bảng nối danh mục với topping tương ứng (ví dụ bánh ngọt sẽ không hiện topping trân châu).

### Đặt hàng & điều phối quầy
- `orders`: Thông tin đơn hàng (`id`, `order_code` tự sinh theo ngày dạng `A001`, `customer_name`, `customer_phone`, `order_type`, `kiosk_id`, `status`, `payment_method`, `payment_status`, `subtotal`, `discount_amount`, `total_price`, `note`, `created_at`).
- `order_items`: Chi tiết từng món trong đơn (`id`, `order_id`, `product_id`, `product_name`, `size`, `quantity`, `unit_price`, `customization` lưu JSON đá/đường/topping, `note`).
- `order_status_logs`: Ghi lại lịch sử đổi trạng thái đơn (`pending` -> `preparing` -> `ready` -> `completed`).
- `users`: Bảng user để mở rộng thêm phần đăng nhập nhân viên và tích điểm khách hàng sau này.

## 4. Các API & WebSocket chính
- `GET /api/menu`: Lấy toàn bộ danh mục, món, size và topping.
- `POST /api/orders`: Tạo đơn mới, tính lại tổng tiền ở backend rồi bắn thông báo sang Kiosk.
- `GET /api/orders`: Lấy danh sách đơn hàng.
- `PATCH /api/orders/{order_id}/status`: Nhân viên đổi trạng thái pha chế và đồng bộ ngay về màn hình khách.
- `/api/admin/...`: Nhóm API CRUD để quản lý danh mục, món, size, topping.
- `WS /ws/admin`: Kênh WebSocket đẩy đơn mới lên màn hình quầy.
- `WS /ws/order/{order_code}`: Kênh WebSocket cập nhật tiến độ đơn hàng cho từng khách.

## 5. Cách chạy dự án

### Chạy Backend
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```
- Server chạy ở `http://localhost:8000` (xem và test API tại `http://localhost:8000/docs`).

### Chạy Frontend
Mở một terminal mới:
```bash
cd frontend
npm install
npm run dev
```
- Trang khách đặt hàng: `http://localhost:5173`
- Màn hình quầy pha chế (Kiosk): `http://localhost:5173/kiosk`