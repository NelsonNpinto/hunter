from datetime import datetime

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String

from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.huter_app.core.database import Base


class ProductCart(Base):
    __tablename__ = "sales_product_cart"

    cart_id: Mapped[str] = mapped_column(String, primary_key=True)
    customer_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("customer_master.customer_id"),
        index=True,
        nullable=False,
    )
    created_by: Mapped[str] = mapped_column(
        String,
        ForeignKey("users.linked_entity_id"),
        index=True,
        nullable=False,
    )
    product_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    variant_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    unit_price: Mapped[float] = mapped_column(Float, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    added_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    created_by_user: Mapped["User"] = relationship("User", foreign_keys=[created_by])