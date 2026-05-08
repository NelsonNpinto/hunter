from datetime import datetime

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String

from datetime import datetime
from typing import Any

from sqlalchemy import String, Float, Integer, DateTime, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship


from app.huter_app.core.database import Base
from app.huter_app.models.users import User


class ProductCart(Base):
    __tablename__ = "sales_product_cart"

    cart_id: Mapped[str] = mapped_column(String, primary_key=True)
    customer_id: Mapped[str] = mapped_column(
        String,
        # ForeignKey("customer_master.customer_id"),
        index=True,
        nullable=False,
    )
    created_by: Mapped[str] = mapped_column(
        String,
        # ForeignKey("users.linked_entity_id"),
        index=True,
        nullable=False,
    )
    product_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    variant_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    unit_price: Mapped[float] = mapped_column(Float, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    added_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    
    product_snapshot: Mapped["ProductCartSnapshot"] = relationship(
        "ProductCartSnapshot",
        uselist=False,
        back_populates="cart",
        cascade="all, delete-orphan",
    )


class ProductCartSnapshot(Base):
    __tablename__ = "sales_product_cart_snapshot"

    snapshot_id: Mapped[str] = mapped_column(String, primary_key=True)

    cart_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("sales_product_cart.cart_id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )

    product_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    variant_sku: Mapped[str] = mapped_column(String, index=True, nullable=False)

    product_description: Mapped[str | None] = mapped_column(String, nullable=True)
    karat: Mapped[str | None] = mapped_column(String, nullable=True)
    metal_type: Mapped[str | None] = mapped_column(String, nullable=True)

    gross_weight_gm: Mapped[float | None] = mapped_column(Float, nullable=True)
    metal_weight_gm: Mapped[float | None] = mapped_column(Float, nullable=True)
    finding_weight_gm: Mapped[float | None] = mapped_column(Float, nullable=True)

    gold_rate_per_gm: Mapped[float | None] = mapped_column(Float, nullable=True)
    gold_amount: Mapped[float | None] = mapped_column(Float, nullable=True)

    diamond_quality: Mapped[str | None] = mapped_column(String, nullable=True)
    total_carats: Mapped[float | None] = mapped_column(Float, nullable=True)
    diamond_amount: Mapped[float | None] = mapped_column(Float, nullable=True)

    certification: Mapped[str | None] = mapped_column(String, nullable=True)

    making_charges: Mapped[float | None] = mapped_column(Float, nullable=True)
    labour_charge: Mapped[float | None] = mapped_column(Float, nullable=True)
    base_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    selling_price: Mapped[float | None] = mapped_column(Float, nullable=True)

    product_type: Mapped[str | None] = mapped_column(String, nullable=True)

    diamond_line: Mapped[list[dict[str, Any]] | None] = mapped_column(
        JSON,
        nullable=True,
    )

    full_snapshot: Mapped[dict[str, Any]] = mapped_column(
        JSON,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        default=datetime.utcnow,
        nullable=False,
    )

    cart: Mapped["ProductCart"] = relationship(
        "ProductCart",
        back_populates="product_snapshot",
    )

    