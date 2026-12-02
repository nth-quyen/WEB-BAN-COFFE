from collections import defaultdict
from fastapi import WebSocket
from . import schemas


class ConnectionManager:
    def __init__(self):
        self.admin_connections: list[WebSocket] = []
        self.order_connections: dict[str, list[WebSocket]] = defaultdict(list)

    async def connect_admin(self, websocket: WebSocket):
        await websocket.accept()
        self.admin_connections.append(websocket)

    def disconnect_admin(self, websocket: WebSocket):
        if websocket in self.admin_connections:
            self.admin_connections.remove(websocket)

    async def connect_order(self, order_code: str, websocket: WebSocket):
        await websocket.accept()
        self.order_connections[order_code].append(websocket)

    def disconnect_order(self, order_code: str, websocket: WebSocket):
        if websocket in self.order_connections[order_code]:
            self.order_connections[order_code].remove(websocket)
        if not self.order_connections[order_code]:
            self.order_connections.pop(order_code, None)

    async def _broadcast_admin(self, payload: dict):
        dead: list[WebSocket] = []
        for ws in self.admin_connections:
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect_admin(ws)

    async def _broadcast_order(self, order_code: str, payload: dict):
        dead: list[WebSocket] = []
        for ws in list(self.order_connections.get(order_code, [])):
            try:
                await ws.send_json(payload)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect_order(order_code, ws)

    async def notify_order_created(self, order: schemas.OrderOut):
        payload = {
            "event": schemas.WSEventType.order_created.value,
            "order": order.model_dump(mode="json"),
        }
        await self._broadcast_admin(payload)

    async def notify_order_status_changed(self, order: schemas.OrderOut):
        payload = {
            "event": schemas.WSEventType.order_status_changed.value,
            "order": order.model_dump(mode="json"),
        }
        await self._broadcast_admin(payload)
        await self._broadcast_order(order.order_code, payload)


ws_manager = ConnectionManager()
