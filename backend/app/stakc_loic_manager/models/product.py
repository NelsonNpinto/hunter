from sqlalchemy import Boolean, Column, Float, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.stakc_loic_manager.core.database import Base


class ProductMaster(Base):
    """Maps to: product_master"""
    __tablename__ = "product_master"
    __table_args__ = {"schema": "sales_mgr"}

    product_id: Mapped[str] = mapped_column(String, primary_key=True)
    design_code = Column(String)
    product_name = Column(String)
    category = Column(String)
    occasion = Column(String)
    gender = Column(String)
    is_active = Column(Boolean)
    image_url = Column(String)
    status = Column(String)


class ProductVariant(Base):
    """Maps to: product_variant"""
    __tablename__ = "product_variant"
    __table_args__ = {"schema": "sales_mgr"}

    variant_sku: Mapped[str] = mapped_column(String, primary_key=True)
    product_id = Column(String)
    product_description = Column(String)
    karat = Column(String)
    metal_type = Column(String)
    gross_weight_gm = Column(Float)
    metal_weight_gm = Column(Float)
    finding_weight_gm = Column(Float)
    gold_rate_per_gm = Column(Float)
    gold_amount = Column(Float)
    diamond_quality = Column(String)
    total_carats = Column(Float)
    diamond_amount = Column(Float)
    certification = Column(String)
    making_charges = Column(Float)
    base_price = Column(Float)
    selling_price = Column(Float)
    product_type = Column(String)
    labour_charge = Column(Float)


class ProductStoneDetail(Base):
    """Maps to: product_stone_detail"""
    __tablename__ = "product_stone_detail"
    __table_args__ = {"schema": "sales_mgr"}

    stone_detail_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    product_id = Column(String)
    stone_type = Column(String)
    pieces = Column(Integer)
    stone_shape = Column(String)
    carats_total = Column(Float)
    pointer_ct_pc = Column(Float)
    size_mm = Column(String)
    clarity = Column(String)
    color = Column(String)
    cut = Column(String)
    quality_label = Column(String)
    quality_id = Column(String)
    setting_type = Column(String)
    rate_per_carat = Column(Float)
    diamond_amount = Column(Float)
