"""
Notification Service
Handles in-app notifications and email notifications for hunters and managers.
"""

import asyncio
from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session

from app.stakc_loic_manager.models.notification import Notification
from app.stakc_loic_manager.models.users import User
from app.stakc_loic_manager.core.notification_ws import notification_ws_manager


class NotificationService:
    """
    Centralized notification service for creating and sending notifications.
    Supports both in-app notifications and email delivery.
    """

    # Notification type constants
    LEAD_ASSIGNED = "LEAD_ASSIGNED"
    LEAD_REASSIGNED = "LEAD_REASSIGNED"
    ORDER_APPROVED = "ORDER_APPROVED"
    ORDER_REJECTED = "ORDER_REJECTED"
    ORDER_REWORK_REQUIRED = "ORDER_REWORK_REQUIRED"
    DISCOUNT_EXCEPTION_APPROVED = "DISCOUNT_EXCEPTION_APPROVED"
    DISCOUNT_EXCEPTION_REJECTED = "DISCOUNT_EXCEPTION_REJECTED"
    TARGET_ASSIGNED = "TARGET_ASSIGNED"
    PERFORMANCE_ALERT = "PERFORMANCE_ALERT"

    @staticmethod
    def _generate_notification_id(db: Session) -> str:
        """Generate next notification ID in NTF-XXXX format"""
        latest = db.query(Notification).filter(
            Notification.notification_id.like("NTF-%")
        ).order_by(Notification.notification_id.desc()).first()

        next_number = 1
        if latest and latest.notification_id:
            try:
                next_number = int(latest.notification_id.split("-")[-1]) + 1
            except ValueError:
                next_number = 1

        return f"NTF-{next_number:05d}"

    @staticmethod
    def create_notification(
        db: Session,
        recipient_id: str,
        recipient_type: str,
        notification_type: str,
        title: str,
        message: str,
        sender_id: Optional[str] = None,
        entity_type: Optional[str] = None,
        entity_id: Optional[str] = None,
        action_url: Optional[str] = None,
        send_email: bool = False
    ) -> Notification:
        """
        Create a new notification.
        
        Args:
            db: Database session
            recipient_id: User ID of the recipient
            recipient_type: HUNTER or MANAGER
            notification_type: Type of notification (use constants)
            title: Notification title
            message: Notification message
            entity_type: Type of related entity (LEAD, ORDER, etc.)
            entity_id: ID of related entity
            action_url: Deep link URL for the notification
            send_email: Whether to send email notification
        
        Returns:
            Created Notification object
        """
        notification_id = NotificationService._generate_notification_id(db)
        now_str = datetime.utcnow().isoformat()

        notification = Notification(
            notification_id=notification_id,
            notification_type=notification_type,
            sender_id=sender_id,
            recipient_id=recipient_id,
            title=title,
            message=message,
            entity_type=entity_type,
            entity_id=entity_id,
            channel="IN_APP",
            severity="INFO",
            status="UNREAD",
            sent_at=now_str,
            delivered_at=now_str,
            action_url=action_url,
            created_at=now_str,
        )

        db.add(notification)
        db.flush()  # Get the ID without committing

        # Send via WebSocket to connected clients
        ws_recipient_id = recipient_id
        recipient_user = db.query(User).filter(User.linked_entity_id == recipient_id).first()
        if recipient_user:
            ws_recipient_id = recipient_user.user_id

        try:
            asyncio.create_task(
                notification_ws_manager.send_to_user(
                    ws_recipient_id,
                    {
                        "type": "notification",
                        "payload": {
                            "notification_id": notification.notification_id,
                            "notification_type": notification.notification_type,
                            "sender_id": notification.sender_id,
                            "recipient_id": notification.recipient_id,
                            "entity_type": notification.entity_type,
                            "entity_id": notification.entity_id,
                            "title": notification.title,
                            "message": notification.message,
                            "channel": notification.channel,
                            "severity": notification.severity,
                            "status": notification.status,
                            "sent_at": notification.sent_at,
                            "delivered_at": notification.delivered_at,
                            "action_url": notification.action_url,
                            "created_at": notification.created_at,
                        },
                    }
                )
            )
        except RuntimeError:
            pass

        # Send email if requested
        if send_email:
            NotificationService._send_email_notification(db, notification)

        return notification

    @staticmethod
    def _send_email_notification(db: Session, notification: Notification):
        """
        Send email notification to recipient using Resend.
        """
        user = None
        try:
            # Get recipient user details
            user = db.query(User).filter(
                (User.user_id == notification.recipient_id)
                | (User.linked_entity_id == notification.recipient_id)
            ).first()
            if not user or not user.email:
                print(f"[EMAIL] Skipped - No email found for user {notification.recipient_id}")
                return

            # Check if Resend API key is configured
            from app.stakc_loic_manager.core.config import settings
            if not settings.resend_api_key:
                print(f"[EMAIL] Skipped - RESEND_API_KEY not configured")
                return

            # Send email using Resend
            import resend
            resend.api_key = settings.resend_api_key

            # Create HTML email template
            html_content = f"""
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                    .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                    .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; }}
                    .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }}
                    .button {{ display: inline-block; padding: 12px 24px; background: #667eea; color: white; text-decoration: none; border-radius: 6px; margin-top: 20px; }}
                    .footer {{ text-align: center; margin-top: 20px; color: #666; font-size: 12px; }}
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h2 style="margin: 0;">{notification.title}</h2>
                    </div>
                    <div class="content">
                        <p>{notification.message}</p>
                        {f'<a href="{notification.action_url}" class="button">View Details</a>' if notification.action_url else ''}
                    </div>
                    <div class="footer">
                        <p>This is an automated notification from {settings.notification_from_name}</p>
                    </div>
                </div>
            </body>
            </html>
            """

            params = {
                "from": f"{settings.notification_from_name} <{settings.notification_from_email}>",
                "to": [user.email],
                "subject": notification.title,
                "html": html_content,
            }

            response = resend.Emails.send(params)
            print(f"[EMAIL] Sent to {user.email} - ID: {response.get('id')}")

            if not notification.delivered_at:
                notification.delivered_at = datetime.utcnow().isoformat()

        except Exception as e:
            print(f"[EMAIL] Failed to send to {user.email if user else 'unknown'}: {e}")

    @staticmethod
    def notify_lead_assigned(
        db: Session,
        hunter_id: str,
        lead_name: str,
        lead_id: str,
        assigned_by: str,
        sender_id: Optional[str] = None,
        send_email: bool = True
    ):
        """Notify hunter when a lead is assigned to them"""
        return NotificationService.create_notification(
            db=db,
            recipient_id=hunter_id,
            recipient_type="HUNTER",
            notification_type=NotificationService.LEAD_ASSIGNED,
            title=f"New Lead Assigned: {lead_name}",
            message=f"You have been assigned a new lead '{lead_name}' by {assigned_by}. Please review and take action.",
            sender_id=sender_id,
            entity_type="LEAD",
            entity_id=lead_id,
            action_url=f"/leads/{lead_id}",
            send_email=send_email
        )

    @staticmethod
    def notify_lead_reassigned(
        db: Session,
        hunter_id: str,
        lead_name: str,
        lead_id: str,
        reassigned_by: str,
        reason: str,
        sender_id: Optional[str] = None,
        send_email: bool = True
    ):
        """Notify hunter when a lead is reassigned to them"""
        return NotificationService.create_notification(
            db=db,
            recipient_id=hunter_id,
            recipient_type="HUNTER",
            notification_type=NotificationService.LEAD_REASSIGNED,
            title=f"Lead Reassigned: {lead_name}",
            message=f"Lead '{lead_name}' has been reassigned to you by {reassigned_by}. Reason: {reason}",
            sender_id=sender_id,
            entity_type="LEAD",
            entity_id=lead_id,
            action_url=f"/leads/{lead_id}",
            send_email=send_email
        )

    @staticmethod
    def notify_order_approved(
        db: Session,
        hunter_id: str,
        order_id: str,
        customer_name: str,
        approved_by: str,
        sender_id: Optional[str] = None,
        send_email: bool = True
    ):
        """Notify hunter when their order is approved"""
        return NotificationService.create_notification(
            db=db,
            recipient_id=hunter_id,
            recipient_type="HUNTER",
            notification_type=NotificationService.ORDER_APPROVED,
            title=f"Order Approved: {order_id}",
            message=f"Your order for '{customer_name}' has been approved by {approved_by}. You can proceed with delivery.",
            sender_id=sender_id,
            entity_type="SALES_ORDER",
            entity_id=order_id,
            action_url=f"/orders/{order_id}",
            send_email=send_email
        )

    @staticmethod
    def notify_order_rejected(
        db: Session,
        hunter_id: str,
        order_id: str,
        customer_name: str,
        rejected_by: str,
        reason: str,
        sender_id: Optional[str] = None,
        send_email: bool = True
    ):
        """Notify hunter when their order is rejected"""
        return NotificationService.create_notification(
            db=db,
            recipient_id=hunter_id,
            recipient_type="HUNTER",
            notification_type=NotificationService.ORDER_REJECTED,
            title=f"Order Rejected: {order_id}",
            message=f"Your order for '{customer_name}' has been rejected by {rejected_by}. Reason: {reason}",
            sender_id=sender_id,
            entity_type="SALES_ORDER",
            entity_id=order_id,
            action_url=f"/orders/{order_id}",
            send_email=send_email
        )

    @staticmethod
    def notify_order_rework(
        db: Session,
        hunter_id: str,
        order_id: str,
        customer_name: str,
        requested_by: str,
        feedback: str,
        send_email: bool = True
    ):
        """Notify hunter when order needs rework"""
        return NotificationService.create_notification(
            db=db,
            recipient_id=hunter_id,
            recipient_type="HUNTER",
            notification_type=NotificationService.ORDER_REWORK_REQUIRED,
            title=f"Order Rework Required: {order_id}",
            message=f"Your order for '{customer_name}' needs rework. Feedback from {requested_by}: {feedback}",
            entity_type="ORDER",
            entity_id=order_id,
            action_url=f"/orders/{order_id}",
            send_email=send_email
        )

    @staticmethod
    def mark_as_read(db: Session, notification_id: str):
        """Mark a notification as read"""
        notification = db.query(Notification).filter(
            Notification.notification_id == notification_id
        ).first()
        
        if notification and not notification.read_at:
            notification.status = "READ"
            notification.read_at = datetime.utcnow().isoformat()

    @staticmethod
    def mark_all_as_read(db: Session, recipient_id: str):
        """Mark all notifications for a user as read"""
        db.query(Notification).filter(
            Notification.recipient_id == recipient_id,
            Notification.read_at == None
        ).update({
            "status": "READ",
            "read_at": datetime.utcnow().isoformat(),
        })

    @staticmethod
    def get_unread_count(db: Session, recipient_id: str) -> int:
        """Get count of unread notifications for a user"""
        return db.query(Notification).filter(
            Notification.recipient_id == recipient_id,
            Notification.read_at == None
        ).count()
