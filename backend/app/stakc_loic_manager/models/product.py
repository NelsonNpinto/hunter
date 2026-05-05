from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, Numeric, String, Text, Boolean

from ..core.database import Base


class ProductMaster(Base):
    __tablename__ = "product_master"
    __table_args__ = {"schema": "public"}

    product_id = Column(String(30), primary_key=True)
    design_code = Column(String(50), nullable=False)
    product_name = Column(String(200), nullable=False)
    category = Column(String(50))
    occasion = Column(String(50))
    gender = Column(String(20))
    is_active = Column(Boolean, default=True)
    status = Column(String(20))
    image_url = Column(Text)
    created_at = Column(DateTime)
    updated_at = Column(DateTime)


class ProductVariant(Base):
    __tablename__ = "product_variant"
    __table_args__ = {"schema": "public"}

    variant_sku = Column(String(100), primary_key=True)
    product_id = Column(String(30), ForeignKey("public.product_master.product_id"), nullable=False)
    product_description = Column(Text)
    karat = Column(String(20))
    metal_type = Column(String(50))
    gross_weight_gm = Column(Numeric(12, 3))
    metal_weight_gm = Column(Numeric(12, 3))
    finding_weight_gm = Column(Numeric(12, 3))
    gold_rate_per_gm = Column(Numeric(12, 2))
    gold_amount = Column(Numeric(14, 2))
    diamond_quality = Column(String(50))
    total_carats = Column(Numeric(12, 4))
    diamond_amount = Column(Numeric(14, 2))
    making_charges = Column(Numeric(14, 2))
    labour_charge = Column(Numeric(14, 2))
    base_price = Column(Numeric(14, 2))
    selling_price = Column(Numeric(14, 2))
    certification = Column(String(50))
    product_type = Column(String(50))
    created_at = Column(DateTime)
    updated_at = Column(DateTime)


class ProductStoneDetail(Base):
    __tablename__ = "product_stone_detail"
    __table_args__ = {"schema": "public"}

    stone_detail_id = Column(Integer, primary_key=True, autoincrement=True)
    product_id = Column(String(30), ForeignKey("public.product_master.product_id"), nullable=False)
    stone_type = Column(String(50))
    pieces = Column(Integer)
    stone_shape = Column(String(50))
    carats_total = Column(Float)
    pointer_ct_pc = Column(Float)
    size_mm = Column(String(50))
    clarity = Column(String(50))
    color = Column(String(50))
    cut = Column(String(50))
    quality_label = Column(String(100))
    quality_id = Column(String(50))
    setting_type = Column(String(50))
    rate_per_carat = Column(Float)
    diamond_amount = Column(Float)
    created_at = Column(DateTime)
    updated_at = Column(DateTime)


class VariantSkuDiamond(Base):
    __tablename__ = "variant_sku_diamond"
    __table_args__ = {"schema": "public"}

    id = Column(Integer, primary_key=True, autoincrement=True)
    variant_sku = Column(String(100), ForeignKey("public.product_variant.variant_sku"), nullable=False)
    product_id = Column(String(30), ForeignKey("public.product_master.product_id"), nullable=False)
    stone_detail_id = Column(Integer)
    line_no = Column(Integer)
    stone_type = Column(String(50))
    pieces = Column(Integer)
    stone_shape = Column(String(50))
    size_mm = Column(String(50))
    pointer_ct_pc = Column(Float)
    carats_total = Column(Float)
    cut = Column(String(50))
    setting_type = Column(String(50))
    clarity = Column(String(50))
    color = Column(String(50))
    diamond_id = Column(String(50))
    quality_label = Column(String(100))
    quality_id = Column(String(50))
    rate_per_carat = Column(Float)
    diamond_amount = Column(Float)


class ProductImage(Base):
    __tablename__ = "product_images"
    __table_args__ = {"schema": "public"}

    id = Column(Integer, primary_key=True, autoincrement=True)
    product_id = Column(String(30), ForeignKey("public.product_master.product_id"), nullable=False)
    image_url = Column(Text)
    created_at = Column(DateTime)
