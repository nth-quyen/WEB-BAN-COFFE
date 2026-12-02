import { useEffect, useState } from "react";

const API_BASE = "http://localhost:8000";
const ACTIVE_ORDER_STORAGE_KEY = "annhien_active_order";

const PRODUCT_IMAGES = {
  "Shan Xanh Quýt Cam":
    "https://minio.thecoffeehouse.com/image/admin/1779184717_shan-tuyet-quyt-cam_400x400.png",
  "Shan Xanh Vải Hibiscus":
    "https://minio.thecoffeehouse.com/image/admin/1779184670_shan-tuyet-vai-hibiscus_400x400.png",
  "Bạc Xỉu Đá":
    "https://minio.thecoffeehouse.com/image/admin/1751598013_bac-xiu-truyen-thong_400x400.png",
  "Phê Sữa Đá":
    "https://minio.thecoffeehouse.com/image/admin/1751597954_ca-phe-phin-nau-da_400x400.png",
  "Trà Đào Cam Sả":
    "https://minio.thecoffeehouse.com/image/admin/1751597662_tra-dao-cam-sa_400x400.png",
  "Trà Sữa Oolong Nướng":
    "https://minio.thecoffeehouse.com/image/admin/1767189270_shan-tuyet_400x400.png",
  "Croissant Trứng Muối":
    "https://minio.thecoffeehouse.com/image/admin/1789120967_thiet-ke-chua-co-ten-18_400x400.png",
};

const ICE_OPTIONS = [
  { label: "Bình thường", value: 100 },
  { label: "Ít đá", value: 50 },
  { label: "Không đá", value: 0 },
];

const SUGAR_OPTIONS = [
  { label: "Bình thường", value: 100 },
  { label: "Ít ngọt", value: 70 },
  { label: "Thêm ngọt", value: 120 },
];

const BAKERY_PREP_OPTIONS = ["Hâm nóng giòn", "Để nguyên (không hâm)"];

function ProductVisual({ product, sizePx = 165 }) {
  const [imgError, setImgError] = useState(false);
  const rawUrl = (product.image_url || "").trim();
  const imgUrl = rawUrl || PRODUCT_IMAGES[product.name];

  useEffect(() => {
    setImgError(false);
  }, [product.id, product.image_url, product.name]);

  if (imgUrl && !imgError) {
    return (
      <img
        src={imgUrl}
        alt={product.name}
        onError={() => setImgError(true)}
        style={{
          width: `${sizePx}px`,
          height: `${sizePx}px`,
          objectFit: "contain",
          borderRadius: "50%",
          background: "#f7efe5",
          padding: "8px",
        }}
      />
    );
  }

  return (
    <div
      style={{
        width: `${sizePx}px`,
        height: `${sizePx}px`,
        borderRadius: "50%",
        background: "#f7efe5",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "13px",
        fontWeight: 700,
        color: "#a96d48",
        textAlign: "center",
        padding: "12px",
      }}
    >
      {product.name}
    </div>
  );
}

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [activeCatId, setActiveCatId] = useState(null);
  const [apiError, setApiError] = useState("");
  const [cart, setCart] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // State cho Popup chi tiết và tùy chỉnh món
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedIce, setSelectedIce] = useState(100);
  const [selectedSugar, setSelectedSugar] = useState(100);
  const [selectedToppings, setSelectedToppings] = useState([]);
  const [bakeryPrep, setBakeryPrep] = useState("Hâm nóng giòn");
  const [modalQty, setModalQty] = useState(1);

  // Thông tin đặt hàng
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  // Khôi phục đơn đang theo dõi từ localStorage nếu có
  const [activeOrder, setActiveOrder] = useState(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_ORDER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const updateActiveOrder = (orderObj) => {
    setActiveOrder(orderObj);
    try {
      if (orderObj) {
        localStorage.setItem(
          ACTIVE_ORDER_STORAGE_KEY,
          JSON.stringify(orderObj),
        );
      } else {
        localStorage.removeItem(ACTIVE_ORDER_STORAGE_KEY);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const formatPrice = (v) => new Intl.NumberFormat("vi-VN").format(v) + "đ";

  useEffect(() => {
    fetch(`${API_BASE}/api/menu`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok || !Array.isArray(data)) {
          throw new Error(data?.detail || "Chưa tải được thực đơn");
        }
        setCategories(data);
        if (data.length > 0) setActiveCatId(data[0].id);
      })
      .catch((err) => setApiError(err.message));
  }, []);

  // Đồng bộ trạng thái mới nhất khi quay lại trang khách và mở WebSocket real-time
  useEffect(() => {
    if (!activeOrder?.order_code) return;

    fetch(`${API_BASE}/api/orders`)
      .then((res) => (res.ok ? res.json() : null))
      .then((list) => {
        if (!Array.isArray(list)) return;
        const fresh = list.find((o) => o.order_code === activeOrder.order_code);
        if (fresh) {
          updateActiveOrder(fresh);
        } else {
          updateActiveOrder(null);
        }
      })
      .catch(() => {});

    const ws = new WebSocket(
      `ws://localhost:8000/ws/order/${activeOrder.order_code}`,
    );
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.order && msg.order.order_code === activeOrder.order_code) {
          updateActiveOrder(msg.order);
        }
      } catch (e) {
        console.error(e);
      }
    };
    return () => ws.close();
  }, [activeOrder?.order_code]);

  const activeCategory = categories.find((c) => c.id === activeCatId);

  const checkIsFood = (product, category = activeCategory) => {
    if (!product) return false;
    const catName = (category?.name || "").toLowerCase();
    const prodName = (product.name || "").toLowerCase();
    const onlyStandardSize =
      product.sizes?.length === 1 &&
      product.sizes[0].size_name?.toLowerCase() === "standard";

    return (
      catName.includes("bánh") ||
      catName.includes("snack") ||
      prodName.includes("croissant") ||
      prodName.includes("bánh") ||
      onlyStandardSize
    );
  };

  const isSelectedFood = checkIsFood(selectedProduct);

  const openProductModal = (product) => {
    setSelectedProduct(product);
    setSelectedSize(product.sizes?.[0] || null);
    setSelectedIce(100);
    setSelectedSugar(100);
    setSelectedToppings([]);
    setBakeryPrep("Hâm nóng giòn");
    setModalQty(1);
  };

  const toggleTopping = (topping) => {
    setSelectedToppings((prev) =>
      prev.some((t) => t.id === topping.id)
        ? prev.filter((t) => t.id !== topping.id)
        : [...prev, topping],
    );
  };

  const modalUnitPrice =
    (selectedSize?.price || 0) +
    (isSelectedFood
      ? 0
      : selectedToppings.reduce((sum, t) => sum + t.price, 0));
  const modalTotalPrice = modalUnitPrice * modalQty;

  const handleConfirmAddToCart = () => {
    if (!selectedProduct || !selectedSize) return;
    const isFood = checkIsFood(selectedProduct);
    const toppingIds = isFood
      ? []
      : selectedToppings.map((t) => t.id).sort((a, b) => a - b);

    const key = isFood
      ? `${selectedProduct.id}-${selectedSize.size_name}-${bakeryPrep}`
      : `${selectedProduct.id}-${selectedSize.size_name}-${selectedIce}-${selectedSugar}-${toppingIds.join(",")}`;

    setCart((prev) => {
      const idx = prev.findIndex((item) => item.key === key);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + modalQty };
        return copy;
      }
      return [
        ...prev,
        {
          key,
          isFood,
          product_id: selectedProduct.id,
          product_name: selectedProduct.name,
          size: selectedSize.size_name,
          ice: isFood ? 0 : selectedIce,
          sugar: isFood ? 0 : selectedSugar,
          toppings: isFood ? [] : selectedToppings,
          topping_ids: toppingIds,
          itemNote: isFood ? bakeryPrep : null,
          unit_price: modalUnitPrice,
          quantity: modalQty,
        },
      ];
    });

    setSelectedProduct(null);
    setCheckoutError("");
    setDrawerOpen(true);
  };

  const updateCartQty = (index, delta) => {
    setCart((prev) =>
      prev
        .map((item, i) =>
          i === index ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const totalCount = cart.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = cart.reduce(
    (sum, i) => sum + i.unit_price * i.quantity,
    0,
  );

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;

    const cleanPhone = customerPhone.trim();
    if (!/^(0|\+84)[0-9]{9,10}$/.test(cleanPhone)) {
      setCheckoutError(
        "Số điện thoại chưa đúng (cần 10–11 số, bắt đầu bằng 0 hoặc +84).",
      );
      return;
    }

    setSubmitting(true);
    setCheckoutError("");

    try {
      const payload = {
        order_type: "online",
        customer_name: customerName.trim(),
        customer_phone: cleanPhone,
        kiosk_id: "Quầy Takeaway #1",
        payment_method: "bank",
        note: note.trim() || null,
        items: cart.map((c) => ({
          product_id: c.product_id,
          size: c.size,
          quantity: c.quantity,
          note: c.itemNote || null,
          customization: {
            ice: c.isFood ? 0 : c.ice,
            sugar: c.isFood ? 0 : c.sugar,
            topping_ids: c.topping_ids,
          },
        })),
      };

      const res = await fetch(`${API_BASE}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = Array.isArray(data?.detail)
          ? data.detail.map((d) => d.msg).join("; ")
          : data?.detail || "Không thể tạo đơn hàng";
        setCheckoutError(msg);
        return;
      }

      setCart([]);
      setNote("");
      updateActiveOrder(data);
      setDrawerOpen(false);
    } catch (err) {
      setCheckoutError("Không kết nối được Backend: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const artClasses = ["milk", "bacxiu", "latte", "coconut"];

  const statusConfig = {
    pending: {
      step: 1,
      badge: "ĐÃ GỬI ĐƠN",
      title: "Quầy đã nhận đơn, đang chờ pha chế...",
      bg: "#fffdf8",
      border: "#d9ded4",
      accent: "#a96d48",
    },
    preparing: {
      step: 2,
      badge: "ĐANG PHA CHẾ",
      title: "Nhân viên đang pha chế đồ uống cho bạn...",
      bg: "#fffbeb",
      border: "#fcd34d",
      accent: "#b45309",
    },
    ready: {
      step: 3,
      badge: "ĐÃ XONG MÓN",
      title: "Đã xong món! Mời bạn lại quầy lấy đồ.",
      bg: "#ecfdf5",
      border: "#34d399",
      accent: "#047857",
    },
    completed: {
      step: 3,
      badge: "HOÀN TẤT",
      title: "Bạn đã nhận đồ thành công. Cảm ơn bạn!",
      bg: "#f3f4f6",
      border: "#d1d5db",
      accent: "#374151",
    },
  };

  const currentStatusUI = activeOrder
    ? statusConfig[activeOrder.status] || statusConfig.pending
    : null;

  return (
    <div className="site-shell">
      <header className="topbar">
        <a href="#top" className="brand">
          <span className="brand-mark" />
          <div>
            AN NHIÊN<span className="brand-dot">.</span>
            <small>TAKEAWAY COFFEE</small>
          </div>
        </a>

        <nav className="main-nav">
          <a href="#top" className="active">
            Trang chủ
          </a>
          <a href="#menu">Thực đơn Mang đi</a>
          <a href="#story">Quy trình lấy đồ</a>
        </nav>

        <div className="header-actions">
          <button
            className="cart-button"
            onClick={() => {
              setCheckoutError("");
              setDrawerOpen(true);
            }}
          >
            <span>Giỏ hàng</span>
            <b>{totalCount}</b>
          </button>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <div className="eyebrow">
            <i className="eyebrow-line" /> CÀ PHÊ MANG ĐI
          </div>
          <h1>
            Cà phê <em>pha mới</em> cho ngày bận rộn.
          </h1>
          <p>
            Chọn món yêu thích, tùy chỉnh lượng đá, đường, topping và đặt mang
            đi trực tuyến. Theo dõi tiến độ pha chế trực tiếp trên màn hình để
            ghé quầy nhận đồ không cần chờ.
          </p>
          <div className="hero-buttons">
            <a href="#menu" className="button button-dark">
              Đặt mang đi ngay <span>→</span>
            </a>
            <a href="#story" className="text-link">
              Cách nhận đồ tại quầy <span>→</span>
            </a>
          </div>
        </div>

        <div className="hero-art">
          <div className="art-sun" />
          <div className="art-sticker">
            100%
            <em>Robusta</em>
          </div>
          <div className="hero-cup">
            <div className="cup-steam">~</div>
            <div className="cup-top">
              <span />
            </div>
            <div className="cup-body">
              <strong>COFFEE</strong>
              <small>TAKEAWAY</small>
            </div>
            <div className="cup-shadow" />
          </div>
          <div className="plant">
            <i />
            <i />
            <i />
            <i />
            <b />
          </div>
          <div className="coffee-bean bean-one" />
          <div className="coffee-bean bean-two" />
          <div className="art-caption">
            <i /> <span>PHA MỚI MỖI LY</span>
          </div>
        </div>
      </section>

      <section className="menu-section" id="menu">
        <div className="section-heading">
          <div>
            <div className="eyebrow">
              <i className="eyebrow-line" /> THỰC ĐƠN MANG ĐI
            </div>
            <h2>
              Chọn món <em>yêu thích</em>
            </h2>
            <p>Bấm vào từng món để xem chi tiết và thêm vào giỏ</p>
          </div>
        </div>

        {apiError && (
          <div
            style={{
              padding: "14px",
              background: "#fee2e2",
              color: "#991b1b",
              borderRadius: "6px",
              marginTop: "14px",
              fontSize: "13px",
            }}
          >
            {apiError}
          </div>
        )}

        <div className="menu-tabs">
          {categories.map((cat) => (
            <button
              key={cat.id}
              className={cat.id === activeCatId ? "selected" : ""}
              onClick={() => setActiveCatId(cat.id)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="product-grid">
          {activeCategory?.products?.map((product, index) => {
            const defaultSize = product.sizes?.[0];
            const isFood = checkIsFood(product);
            return (
              <div
                key={product.id}
                className="product-card"
                onClick={() => openProductModal(product)}
                style={{ cursor: "pointer" }}
              >
                <div
                  className={`product-art ${artClasses[index % artClasses.length]}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <span className="product-tag">MANG ĐI</span>
                  <span className="product-number">0{index + 1}</span>
                  <ProductVisual product={product} sizePx={165} />
                </div>

                <div className="product-info">
                  <div className="product-category">{activeCategory.name}</div>
                  <div className="product-title-row">
                    <h3>{product.name}</h3>
                    <strong>{formatPrice(defaultSize?.price || 0)}</strong>
                  </div>
                  <p>
                    {product.description ||
                      "Thức uống và bánh tươi mới mỗi ngày."}
                  </p>

                  <button
                    className="add-button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openProductModal(product);
                    }}
                  >
                    +{" "}
                    <span>{isFood ? "Chọn bánh" : "Chọn món & Tùy chỉnh"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section
        id="story"
        style={{
          maxWidth: "1180px",
          margin: "24px auto 48px",
          padding: "32px 28px",
          background: "#f4f2ea",
          borderRadius: "16px",
          border: "1px solid #e4e1d5",
        }}
      >
        <div className="eyebrow">
          <i className="eyebrow-line" /> QUY TRÌNH ĐẶT MÓN
        </div>
        <h2
          style={{
            fontFamily: "Playfair Display, serif",
            fontSize: "28px",
            margin: "6px 0 20px",
            color: "#234332",
          }}
        >
          3 bước đặt trước, <em>nhận đồ tại quầy</em>
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "18px",
          }}
        >
          <div
            style={{
              background: "#fffdf8",
              padding: "18px",
              borderRadius: "12px",
              border: "1px solid #e8e5da",
            }}
          >
            <strong style={{ color: "#a96d48", fontSize: "13px" }}>
              BƯỚC 01 - CHỌN MÓN
            </strong>
            <h4 style={{ margin: "6px 0", color: "#234332" }}>
              Tùy chỉnh đúng gu
            </h4>
            <p
              style={{
                margin: 0,
                fontSize: "13px",
                color: "#68746a",
                lineHeight: 1.5,
              }}
            >
              Chọn size, lượng đá, độ ngọt, topping cho đồ uống hoặc yêu cầu hâm
              nóng bánh ngọt.
            </p>
          </div>
          <div
            style={{
              background: "#fffdf8",
              padding: "18px",
              borderRadius: "12px",
              border: "1px solid #e8e5da",
            }}
          >
            <strong style={{ color: "#a96d48", fontSize: "13px" }}>
              BƯỚC 02 - THEO DÕI ĐƠN
            </strong>
            <h4 style={{ margin: "6px 0", color: "#234332" }}>
              Cập nhật từ quầy pha chế
            </h4>
            <p
              style={{
                margin: 0,
                fontSize: "13px",
                color: "#68746a",
                lineHeight: 1.5,
              }}
            >
              Trạng thái pha chế tự động cập nhật ngay trên trang.
            </p>
          </div>
          <div
            style={{
              background: "#fffdf8",
              padding: "18px",
              borderRadius: "12px",
              border: "1px solid #e8e5da",
            }}
          >
            <strong style={{ color: "#a96d48", fontSize: "13px" }}>
              BƯỚC 03 - NHẬN ĐỒ TẠI QUẦY
            </strong>
            <h4 style={{ margin: "6px 0", color: "#234332" }}>
              Đọc mã đơn và mang đi
            </h4>
            <p
              style={{
                margin: 0,
                fontSize: "13px",
                color: "#68746a",
                lineHeight: 1.5,
              }}
            >
              Khi thẻ đơn báo xanh "Đã xong món", bạn chỉ cần đọc mã số (VD:
              #A001) tại Quầy để nhận đồ và lấy bill.
            </p>
          </div>
        </div>
      </section>

      <footer>
        <a href="#top" className="brand footer-brand">
          <span className="brand-mark" />
          AN NHIÊN<span className="brand-dot">.</span>
        </a>
        <p>Hệ thống đặt đồ uống Takeaway.</p>
        <span className="copyright">© 2026 An Nhiên Takeaway Coffee</span>
      </footer>

      {activeOrder && currentStatusUI && (
        <div
          style={{
            position: "fixed",
            bottom: "20px",
            right: "20px",
            width: "340px",
            maxWidth: "calc(100vw - 32px)",
            background: currentStatusUI.bg,
            border: `2px solid ${currentStatusUI.border}`,
            borderRadius: "16px",
            padding: "16px 18px",
            boxShadow: "0 14px 34px rgba(0, 0, 0, 0.16)",
            zIndex: 350,
            transition: "all 0.25s ease",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "6px",
            }}
          >
            <span
              style={{
                fontSize: "11px",
                fontWeight: 800,
                letterSpacing: "0.04em",
                padding: "3px 8px",
                borderRadius: "999px",
                background: currentStatusUI.accent,
                color: "#fff",
              }}
            >
              {currentStatusUI.badge}
            </span>
            <button
              type="button"
              title="Ẩn thẻ theo dõi"
              onClick={() => updateActiveOrder(null)}
              style={{
                border: "none",
                background: "transparent",
                color: "#68746a",
                fontSize: "15px",
                cursor: "pointer",
              }}
            >
              ✕
            </button>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              marginBottom: "6px",
            }}
          >
            <div
              style={{ fontSize: "24px", fontWeight: 800, color: "#234332" }}
            >
              Đơn #{activeOrder.order_code}
            </div>
            <div style={{ fontSize: "12px", color: "#68746a" }}>
              Khách: <b>{activeOrder.customer_name}</b>
            </div>
          </div>

          <div
            style={{
              fontSize: "13px",
              fontWeight: 700,
              color: currentStatusUI.accent,
              marginBottom: "10px",
            }}
          >
            {currentStatusUI.title}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: "6px",
              marginBottom: "10px",
            }}
          >
            {[
              { step: 1, label: "1. Đã nhận" },
              { step: 2, label: "2. Đang pha" },
              { step: 3, label: "3. Sẵn sàng" },
            ].map((s) => {
              const passed = currentStatusUI.step >= s.step;
              return (
                <div key={s.step}>
                  <div
                    style={{
                      height: "5px",
                      borderRadius: "999px",
                      background: passed ? currentStatusUI.accent : "#e5e7eb",
                      marginBottom: "4px",
                    }}
                  />
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: passed ? 700 : 400,
                      color: passed ? "#234332" : "#9ca3af",
                    }}
                  >
                    {s.label}
                  </div>
                </div>
              );
            })}
          </div>

          {activeOrder.items?.length > 0 && (
            <div
              style={{
                fontSize: "12px",
                color: "#4b5563",
                borderTop: "1px dashed #d1d5db",
                paddingTop: "8px",
              }}
            >
              {activeOrder.items.map((it) => (
                <div key={it.id}>
                  - {it.quantity}x <b>{it.product_name}</b> ({it.size})
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {selectedProduct && (
        <div
          onClick={() => setSelectedProduct(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.48)",
            zIndex: 400,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "460px",
              maxHeight: "90vh",
              background: "#ffffff",
              borderRadius: "16px",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 45px rgba(0,0,0,0.22)",
            }}
          >
            <div
              style={{
                padding: "14px 18px 0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <button
                onClick={() => setSelectedProduct(null)}
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "50%",
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  fontSize: "16px",
                }}
              >
                ‹
              </button>
              <span
                style={{ fontSize: "12px", color: "#7e8278", fontWeight: 600 }}
              >
                {isSelectedFood ? "CHI TIẾT BÁNH" : "TÙY CHỈNH THỨC UỐNG"}
              </span>
              <button
                onClick={() => setSelectedProduct(null)}
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "50%",
                  border: "1px solid #e5e7eb",
                  background: "#fff",
                  fontSize: "14px",
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{ padding: "12px 22px 20px", overflowY: "auto", flex: 1 }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  marginBottom: "14px",
                }}
              >
                <ProductVisual product={selectedProduct} sizePx={180} />
              </div>

              <h2
                style={{
                  margin: "0 0 4px",
                  fontSize: "21px",
                  color: "#253c32",
                }}
              >
                {selectedProduct.name}
              </h2>
              <div
                style={{
                  fontSize: "17px",
                  fontWeight: 700,
                  color: "#a96d48",
                  marginBottom: "8px",
                }}
              >
                {formatPrice(modalUnitPrice)}
              </div>
              <p
                style={{
                  margin: "0 0 18px",
                  fontSize: "13px",
                  color: "#68746a",
                  lineHeight: 1.55,
                }}
              >
                {selectedProduct.description}
              </p>

              {isSelectedFood ? (
                <div>
                  <div
                    style={{
                      fontSize: "13px",
                      fontWeight: 700,
                      marginBottom: "8px",
                      color: "#253c32",
                    }}
                  >
                    Phục vụ mang đi
                  </div>
                  <div
                    style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}
                  >
                    {BAKERY_PREP_OPTIONS.map((opt) => {
                      const active = bakeryPrep === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setBakeryPrep(opt)}
                          style={{
                            padding: "8px 14px",
                            borderRadius: "999px",
                            border: active
                              ? "1.5px solid #e57905"
                              : "1px solid #d9ded4",
                            background: active ? "#fff7ed" : "#fff",
                            color: active ? "#c2410c" : "#253c32",
                            fontSize: "13px",
                            fontWeight: active ? 700 : 500,
                          }}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  {selectedProduct.sizes?.length > 0 && (
                    <div style={{ marginBottom: "16px" }}>
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          marginBottom: "8px",
                          color: "#253c32",
                        }}
                      >
                        Chọn size <span style={{ color: "#e57905" }}>*</span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: "8px",
                        }}
                      >
                        {selectedProduct.sizes.map((s) => {
                          const active = selectedSize?.id === s.id;
                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setSelectedSize(s)}
                              style={{
                                padding: "8px 14px",
                                borderRadius: "999px",
                                border: active
                                  ? "1.5px solid #e57905"
                                  : "1px solid #d9ded4",
                                background: active ? "#fff7ed" : "#fff",
                                color: active ? "#c2410c" : "#253c32",
                                fontSize: "13px",
                                fontWeight: active ? 700 : 500,
                              }}
                            >
                              Size {s.size_name}: {formatPrice(s.price)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div style={{ marginBottom: "16px" }}>
                    <div
                      style={{
                        fontSize: "13px",
                        fontWeight: 700,
                        marginBottom: "8px",
                        color: "#253c32",
                      }}
                    >
                      Lượng đá <span style={{ color: "#e57905" }}>*</span>
                    </div>
                    <div
                      style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}
                    >
                      {ICE_OPTIONS.map((opt) => {
                        const active = selectedIce === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setSelectedIce(opt.value)}
                            style={{
                              padding: "8px 14px",
                              borderRadius: "999px",
                              border: active
                                ? "1.5px solid #e57905"
                                : "1px solid #d9ded4",
                              background: active ? "#fff7ed" : "#fff",
                              color: active ? "#c2410c" : "#253c32",
                              fontSize: "13px",
                              fontWeight: active ? 700 : 500,
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ marginBottom: "16px" }}>
                    <div
                      style={{
                        fontSize: "13px",
                        fontWeight: 700,
                        marginBottom: "8px",
                        color: "#253c32",
                      }}
                    >
                      Độ ngọt <span style={{ color: "#e57905" }}>*</span>
                    </div>
                    <div
                      style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}
                    >
                      {SUGAR_OPTIONS.map((opt) => {
                        const active = selectedSugar === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setSelectedSugar(opt.value)}
                            style={{
                              padding: "8px 14px",
                              borderRadius: "999px",
                              border: active
                                ? "1.5px solid #e57905"
                                : "1px solid #d9ded4",
                              background: active ? "#fff7ed" : "#fff",
                              color: active ? "#c2410c" : "#253c32",
                              fontSize: "13px",
                              fontWeight: active ? 700 : 500,
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {activeCategory?.toppings?.length > 0 && (
                    <div>
                      <div
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          marginBottom: "8px",
                          color: "#253c32",
                        }}
                      >
                        Thêm Topping (Tùy chọn)
                      </div>
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                        }}
                      >
                        {activeCategory.toppings.map((top) => {
                          const checked = selectedToppings.some(
                            (t) => t.id === top.id,
                          );
                          return (
                            <label
                              key={top.id}
                              onClick={() => toggleTopping(top)}
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                padding: "10px 12px",
                                borderRadius: "10px",
                                background: checked ? "#fff7ed" : "#f7f7f5",
                                border: checked
                                  ? "1px solid #fdba74"
                                  : "1px solid transparent",
                                cursor: "pointer",
                                fontSize: "13px",
                              }}
                            >
                              <span>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {}}
                                  style={{
                                    marginRight: "8px",
                                    accentColor: "#e57905",
                                  }}
                                />
                                {top.name}
                              </span>
                              <strong style={{ color: "#a96d48" }}>
                                +{formatPrice(top.price)}
                              </strong>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            <div
              style={{
                padding: "14px 20px",
                borderTop: "1px solid #eeece4",
                background: "#fff",
                display: "flex",
                alignItems: "center",
                gap: "14px",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "12px" }}
              >
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "50%",
                    border: "1px solid #fdba74",
                    background: "#fff7ed",
                    color: "#e57905",
                    fontSize: "18px",
                    fontWeight: 700,
                  }}
                >
                  −
                </button>
                <strong
                  style={{
                    fontSize: "15px",
                    minWidth: "16px",
                    textAlign: "center",
                  }}
                >
                  {modalQty}
                </strong>
                <button
                  type="button"
                  onClick={() => setModalQty((q) => q + 1)}
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "50%",
                    border: "1px solid #fdba74",
                    background: "#fff7ed",
                    color: "#e57905",
                    fontSize: "18px",
                    fontWeight: 700,
                  }}
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleConfirmAddToCart}
                style={{
                  flex: 1,
                  padding: "13px 18px",
                  borderRadius: "999px",
                  border: "none",
                  background: "#e57905",
                  color: "#fff",
                  fontSize: "14px",
                  fontWeight: 700,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>Thêm vào giỏ</span>
                <span>{formatPrice(modalTotalPrice)}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {drawerOpen && (
        <div
          onClick={() => setDrawerOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            zIndex: 450,
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "410px",
              background: "#fffdf8",
              height: "100%",
              padding: "22px",
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h3 style={{ margin: 0, fontFamily: "Playfair Display, serif" }}>
                Giỏ hàng Mang đi
              </h3>
              <button
                onClick={() => setDrawerOpen(false)}
                style={{
                  border: "none",
                  background: "transparent",
                  fontSize: "20px",
                }}
              >
                ✕
              </button>
            </div>

            {cart.length === 0 ? (
              <p style={{ fontSize: "13px", color: "#7e8278" }}>
                Giỏ hàng đang trống. Hãy chọn món từ thực đơn nhé!
              </p>
            ) : (
              <form
                onSubmit={handleCheckout}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                {cart.map((item, idx) => (
                  <div
                    key={item.key}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      padding: "10px 0",
                      borderBottom: "1px solid #eeece4",
                      fontSize: "13px",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <strong>{item.product_name}</strong>
                      {!item.isFood && ` (Size ${item.size})`}
                      <div
                        style={{
                          color: "#7e8278",
                          fontSize: "12px",
                          marginTop: "2px",
                        }}
                      >
                        {item.isFood ? (
                          item.itemNote
                        ) : (
                          <>
                            Đá {item.ice}% - Ngọt {item.sugar}%
                            {item.toppings.length > 0 &&
                              ` - Thêm ${item.toppings.map((t) => t.name).join(", ")}`}
                          </>
                        )}
                      </div>
                      <div
                        style={{
                          color: "#a96d48",
                          fontWeight: 700,
                          marginTop: "3px",
                        }}
                      >
                        {formatPrice(item.unit_price)}
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => updateCartQty(idx, -1)}
                      >
                        -
                      </button>
                      <b>{item.quantity}</b>
                      <button
                        type="button"
                        onClick={() => updateCartQty(idx, 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}

                <div
                  style={{
                    fontSize: "15px",
                    fontWeight: 700,
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: "6px",
                  }}
                >
                  <span>Tổng cộng:</span>
                  <span>{formatPrice(totalPrice)}</span>
                </div>

                <input
                  required
                  placeholder="Tên người nhận *"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  style={{
                    padding: "9px",
                    border: "1px solid #d9ded4",
                    borderRadius: "4px",
                  }}
                />
                <input
                  required
                  type="tel"
                  pattern="^(0|\+84)[0-9]{9,10}$"
                  title="Vui lòng nhập số điện thoại hợp lệ!"
                  placeholder="Số điện thoại *"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  style={{
                    padding: "9px",
                    border: "1px solid #d9ded4",
                    borderRadius: "4px",
                  }}
                />
                <input
                  placeholder="Ghi chú thêm cho quầy..."
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  style={{
                    padding: "9px",
                    border: "1px solid #d9ded4",
                    borderRadius: "4px",
                  }}
                />

                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: "6px",
                    background: "#f4f2ea",
                    border: "1px solid #d9ded4",
                    fontSize: "13px",
                    color: "#234332",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span>Phương thức thanh toán:</span>
                  <strong>Quét mã QR </strong>
                </div>

                {checkoutError && (
                  <div
                    style={{
                      padding: "10px",
                      background: "#fee2e2",
                      color: "#991b1b",
                      borderRadius: "6px",
                      fontSize: "12px",
                      wordBreak: "break-word",
                    }}
                  >
                    {checkoutError}
                  </div>
                )}

                <button
                  type="submit"
                  className="button button-dark"
                  style={{
                    justifyContent: "center",
                    border: "none",
                    marginTop: "6px",
                  }}
                  disabled={submitting}
                >
                  {submitting ? "Đang gửi đơn..." : "Xác nhận đặt Mang đi"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
