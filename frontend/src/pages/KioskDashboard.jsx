import { useEffect, useState } from "react";

const API_BASE = "http://localhost:8000";
const WS_URL = "ws://localhost:8000/ws/admin";

export default function KioskDashboard() {
  const [orders, setOrders] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);

  const upsertOrder = (incoming) => {
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === incoming.id);
      if (exists) {
        return prev.map((o) => (o.id === incoming.id ? incoming : o));
      }
      return [incoming, ...prev];
    });
  };

  useEffect(() => {
    let ws = null;
    let retryTimer = null;
    let closedByUs = false;

    const loadOrders = () => {
      fetch(`${API_BASE}/api/orders`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setOrders(data);
        })
        .catch((err) => console.error("Lỗi tải danh sách đơn:", err));
    };

    const connect = () => {
      ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        setWsConnected(true);
        loadOrders(); // tải lại để bù các đơn bị lỡ lúc mất kết nối
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!closedByUs) retryTimer = setTimeout(connect, 3000); // tự nối lại sau 3s
      };

      ws.onerror = () => setWsConnected(false);

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.order) {
            upsertOrder(msg.order);
          }
        } catch (e) {
          console.error("Lỗi parse WS message:", e);
        }
      };
    };

    connect();

    return () => {
      closedByUs = true;
      clearTimeout(retryTimer);
      if (ws) ws.close();
    };
  }, []);

  const handleUpdateStatus = async (orderId, nextStatus) => {
    try {
      const res = await fetch(`${API_BASE}/api/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        const updated = await res.json();
        upsertOrder(updated);
      }
    } catch (err) {
      console.error("Lỗi cập nhật trạng thái:", err);
    }
  };

  const formatPrice = (v) => new Intl.NumberFormat("vi-VN").format(v) + "đ";

  const formatPercent = (val) => {
    if (val === undefined || val === null) return "100%";
    const str = String(val);
    return str.endsWith("%") ? str : `${str}%`;
  };

  const pendingOrders = orders.filter((o) => o.status === "pending");
  const preparingOrders = orders.filter((o) => o.status === "preparing");
  const readyOrders = orders.filter((o) => o.status === "ready");

  const accentByStatus = {
    pending: "#d97706",
    preparing: "#2563eb",
    ready: "#059669",
  };

  const renderOrderCard = (order, actionLabel, nextStatus, btnBg) => (
    <div
      key={order.id}
      style={{
        background: "#ffffff",
        borderRadius: "12px",
        padding: "16px",
        marginBottom: "12px",
        border: "1px solid #e5e4dc",
        borderLeft: `4px solid ${accentByStatus[order.status] || "#234332"}`,
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.04)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          paddingBottom: "10px",
          borderBottom: "1px dashed #e5e7eb",
          gap: "8px",
        }}
      >
        <div>
          <div
            style={{
              fontSize: "20px",
              fontWeight: 800,
              color: "#234332",
              lineHeight: 1.1,
            }}
          >
            #{order.order_code}
          </div>
          <div style={{ fontSize: "13px", color: "#374151", marginTop: "4px" }}>
            <strong>{order.customer_name}</strong>
            {order.customer_phone ? ` • ${order.customer_phone}` : ""}
          </div>
        </div>

        <div style={{ textAlign: "right" }}>
          <span
            style={{
              display: "inline-block",
              fontSize: "11px",
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: "999px",
              background:
                order.payment_status === "paid" ? "#dcfce7" : "#fef3c7",
              color: order.payment_status === "paid" ? "#166534" : "#92400e",
            }}
          >
            {order.payment_status === "paid" ? "Đã thanh toán" : "Thu tiền mặt"}
          </span>
          <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "4px" }}>
            {new Date(order.created_at).toLocaleTimeString("vi-VN")}
          </div>
        </div>
      </div>

      <ul style={{ listStyle: "none", padding: 0, margin: "12px 0" }}>
        {order.items?.map((item) => {
          const custom = item.customization || {};
          const toppings = custom.toppings?.map((t) => t.name).join(", ");
          const isBakery = item.size?.toLowerCase() === "standard";

          return (
            <li
              key={item.id}
              style={{
                padding: "6px 0",
                borderBottom: "1px solid #f5f5f0",
              }}
            >
              <div
                style={{ fontSize: "14px", fontWeight: 700, color: "#1f2937" }}
              >
                {item.quantity}x {item.product_name}
                {!isBakery ? ` (Size ${item.size})` : ""}
              </div>

              <div
                style={{ fontSize: "12px", color: "#6b7280", marginTop: "2px" }}
              >
                {isBakery ? (
                  <span>{item.note || "Phục vụ tiêu chuẩn"}</span>
                ) : (
                  <span>
                    Đá: {formatPercent(custom.ice)} • Đường:{" "}
                    {formatPercent(custom.sugar)}
                    {toppings ? ` • + ${toppings}` : ""}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {order.note && (
        <div
          style={{
            fontSize: "12px",
            background: "#fffbeb",
            color: "#92400e",
            padding: "6px 10px",
            borderRadius: "6px",
            marginBottom: "10px",
          }}
        >
          Ghi chú: {order.note}
        </div>
      )}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingTop: "8px",
          gap: "10px",
        }}
      >
        <span style={{ fontSize: "15px", fontWeight: 800, color: "#a96d48" }}>
          {formatPrice(order.total_price)}
        </span>

        <button
          type="button"
          onClick={() => handleUpdateStatus(order.id, nextStatus)}
          style={{
            padding: "8px 14px",
            borderRadius: "8px",
            border: "none",
            background: btnBg,
            color: "#ffffff",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          {actionLabel}
        </button>
      </div>
    </div>
  );

  return (
    <div
      style={{
        maxWidth: "1240px",
        margin: "0 auto",
        padding: "24px 20px 48px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e4e1d5",
          borderRadius: "14px",
          padding: "18px 22px",
          marginBottom: "22px",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "14px",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: "22px", color: "#234332" }}>
            Quầy Pha Chế — AN NHIÊN.
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#68746a" }}>
            Bảng điều phối đơn hàng
          </p>
        </div>

        <span
          style={{
            padding: "6px 12px",
            borderRadius: "999px",
            fontSize: "12px",
            fontWeight: 700,
            background: wsConnected ? "#dcfce7" : "#fee2e2",
            color: wsConnected ? "#166534" : "#991b1b",
          }}
        >
          {wsConnected ? "● Đã kết nối" : "● Mất kết nối WS"}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "18px",
          alignItems: "start",
        }}
      >
        <div
          style={{
            background: "#f2f1ea",
            borderRadius: "14px",
            padding: "16px",
            minHeight: "420px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "14px",
              fontWeight: 700,
              color: "#234332",
            }}
          >
            <span>Chờ xác nhận</span>
            <span
              style={{
                background: "#ffffff",
                padding: "2px 10px",
                borderRadius: "999px",
                fontSize: "12px",
              }}
            >
              {pendingOrders.length}
            </span>
          </div>

          {pendingOrders.length === 0 ? (
            <p
              style={{
                fontSize: "13px",
                color: "#8c9186",
                textAlign: "center",
                marginTop: "40px",
              }}
            >
              Chưa có đơn mới chờ duyệt
            </p>
          ) : (
            pendingOrders.map((o) =>
              renderOrderCard(o, "Nhận pha chế →", "preparing", "#d97706"),
            )
          )}
        </div>

        <div
          style={{
            background: "#f2f1ea",
            borderRadius: "14px",
            padding: "16px",
            minHeight: "420px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "14px",
              fontWeight: 700,
              color: "#234332",
            }}
          >
            <span>Đang pha chế</span>
            <span
              style={{
                background: "#ffffff",
                padding: "2px 10px",
                borderRadius: "999px",
                fontSize: "12px",
              }}
            >
              {preparingOrders.length}
            </span>
          </div>

          {preparingOrders.length === 0 ? (
            <p
              style={{
                fontSize: "13px",
                color: "#8c9186",
                textAlign: "center",
                marginTop: "40px",
              }}
            >
              Quầy đang rảnh
            </p>
          ) : (
            preparingOrders.map((o) =>
              renderOrderCard(o, "Báo xong món →", "ready", "#234332"),
            )
          )}
        </div>

        <div
          style={{
            background: "#f2f1ea",
            borderRadius: "14px",
            padding: "16px",
            minHeight: "420px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "14px",
              fontWeight: 700,
              color: "#234332",
            }}
          >
            <span>Sẵn sàng lấy đồ</span>
            <span
              style={{
                background: "#ffffff",
                padding: "2px 10px",
                borderRadius: "999px",
                fontSize: "12px",
              }}
            >
              {readyOrders.length}
            </span>
          </div>

          {readyOrders.length === 0 ? (
            <p
              style={{
                fontSize: "13px",
                color: "#8c9186",
                textAlign: "center",
                marginTop: "40px",
              }}
            >
              Chưa có đơn chờ khách nhận
            </p>
          ) : (
            readyOrders.map((o) =>
              renderOrderCard(o, "Khách đã nhận ✓", "completed", "#059669"),
            )
          )}
        </div>
      </div>
    </div>
  );
}
