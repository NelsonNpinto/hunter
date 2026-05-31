from typing import Any, List
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, status
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from ...core.config import settings
from ...core.database import get_db
from ...core.notification_ws import notification_ws_manager
from ...models.notification import Notification
from ...models.users import User
from .auth import get_current_user


router = APIRouter()


def _get_user_id_from_token(token: str) -> str:
    try:
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        return str(user_id)
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")


def _resolve_ws_token(websocket: WebSocket) -> str | None:
    token = websocket.query_params.get("token")
    if token:
        return token

    auth = websocket.headers.get("authorization")
    if not auth:
        return None

    parts = auth.split(" ")
    if len(parts) == 2 and parts[0].lower() == "bearer":
        return parts[1]

    return None


@router.get("/")
def get_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not current_user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    recipient_ids = [current_user.user_id]
    if current_user.linked_entity_id:
        recipient_ids.append(current_user.linked_entity_id)

    notifications = (
        db.query(Notification)
        .filter(Notification.recipient_id.in_(recipient_ids))
        .order_by(Notification.created_at.desc())
        .limit(100)
        .all()
    )

    result: List[dict[str, Any]] = []
    for n in notifications:
        now = datetime.utcnow()
        result.append(
            {
                "notification_id": n.notification_id,
                "notification_type": n.notification_type or "",
                "sender_id": n.sender_id or "",
                "recipient_id": n.recipient_id,
                "entity_type": n.entity_type or "",
                "entity_id": n.entity_id or "",
                "title": n.title or "",
                "message": n.message or "",
                "channel": n.channel or "",
                "severity": n.severity or "",
                "status": n.status or "",
                "action_url": n.action_url,
                "sent_at": n.sent_at or n.created_at or now,
                "created_at": n.created_at or now,
                "updated_at": n.created_at or now,
            }
        )

    return result


@router.websocket("/ws")
async def notifications_ws(websocket: WebSocket):
    from ...core.database import SessionLocal
    
    token = _resolve_ws_token(websocket)
    if not token:
        await websocket.close(code=1008)
        return

    try:
        user_id = _get_user_id_from_token(token)
    except HTTPException:
        await websocket.close(code=1008)
        return

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.user_id == user_id).first()
        if not user:
            await websocket.close(code=1008)
            return

        await notification_ws_manager.connect(user_id, websocket)

        # Send pending notifications (unread only)
        recipient_ids = [user.user_id]
        if user.linked_entity_id:
            recipient_ids.append(user.linked_entity_id)
        pending = (
            db.query(Notification)
            .filter(Notification.recipient_id.in_(recipient_ids))
            .filter(Notification.read_at.is_(None))
            .order_by(Notification.created_at.desc())
            .limit(50)
            .all()
        )
        for n in pending:
            await websocket.send_json(
                {
                    "type": "notification",
                    "payload": {
                        "notification_id": n.notification_id,
                        "notification_type": n.notification_type,
                        "sender_id": n.sender_id,
                        "recipient_id": n.recipient_id,
                        "entity_type": n.entity_type,
                        "entity_id": n.entity_id,
                        "title": n.title,
                        "message": n.message,
                        "channel": n.channel,
                        "severity": n.severity,
                        "status": n.status,
                        "sent_at": n.sent_at,
                        "delivered_at": n.delivered_at,
                        "read_at": n.read_at,
                        "action_url": n.action_url,
                        "created_at": n.created_at,
                    },
                }
            )

        # Mark as delivered
        now = datetime.utcnow().isoformat()
        for n in pending:
            if n.delivered_at is None:
                n.delivered_at = now
        db.commit()

        try:
            while True:
                message: Any = await websocket.receive_json()
                if isinstance(message, dict) and message.get("type") == "ping":
                    await websocket.send_json({"type": "pong"})
                    continue

                if not isinstance(message, dict):
                    continue

                msg_type = message.get("type")
                notification_id = message.get("notification_id")
                if msg_type == "read" and notification_id:
                    n = (
                        db.query(Notification)
                        .filter(Notification.notification_id == str(notification_id))
                        .filter(Notification.recipient_id == user_id)
                        .first()
                    )
                    if n and n.read_at is None:
                        n.read_at = datetime.utcnow().isoformat()
                        db.commit()
        except WebSocketDisconnect:
            await notification_ws_manager.disconnect(user_id, websocket)
        except Exception:
            await notification_ws_manager.disconnect(user_id, websocket)
            try:
                await websocket.close()
            except Exception:
                pass
    finally:
        db.close()
