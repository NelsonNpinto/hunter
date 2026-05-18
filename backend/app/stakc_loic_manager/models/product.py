from sqlalchemy import Column, Date, DateTime, Float, ForeignKey, Integer, Numeric, String, Text, Boolean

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
    last_update_date = Column(Date)
    created_at = Column(DateTime)
    updated_at = Column(DateTime)


class ProductVariant(Base):
    __tablename__ = "product_variant"
    __table_args__ = {"schema": "public"}

    variant_sku = Column(String(100), primary_key=True)
    product_id = Column(String(50), ForeignKey("public.product_master.product_id"), nullable=True)
    type = Column(String(50), nullable=True)
    product_description = Column(Text, nullable=True)
    gross_weight = Column(Numeric, nullable=True)
    net_weight = Column(Numeric, nullable=True)
    karat = Column(String(20), nullable=True)
    metal_type = Column(String(50), nullable=True)
    total_gold_weight_gm = Column(Numeric, nullable=True)
    metal_weight_gm = Column(Numeric, nullable=True)
    finding_weight_gm = Column(Numeric, nullable=True)
    gold_rate_per_gm = Column(Numeric, nullable=True)
    gold_amount = Column(Numeric, nullable=True)
    diamond_quality = Column(String(50), nullable=True)
    total_carats = Column(Numeric, nullable=True)
    diamond_weight = Column(Numeric, nullable=True)
    diamond_amount = Column(Numeric, nullable=True)
    certification = Column(String(100), nullable=True)
    making_charges = Column(Numeric, nullable=True)
    labour_charge = Column(Numeric, nullable=True)
    base_price = Column(Numeric, nullable=True)
    selling_price = Column(Numeric, nullable=True)
    updated_at = Column(DateTime, nullable=True)


class ProductStoneDetail(Base):
    __tablename__ = "product_stone_detail"
    __table_args__ = {"schema": "public"}

    stone_detail_id = Column(String(30), primary_key=True)
    product_id = Column(String(30), ForeignKey("public.product_master.product_id"), nullable=False)
    stone_type = Column(String(50), nullable=True)
    pieces = Column(Integer, nullable=True)
    stone_shape = Column(String(50), nullable=True)
    carats_total = Column(Numeric, nullable=True)
    pointer_ct_pc = Column(Numeric, nullable=True)
    size_mm = Column(Numeric, nullable=True)
    clarity = Column(String(50), nullable=True)
    color = Column(String(20), nullable=True)
    cut = Column(String(50), nullable=True)
    quality_label = Column(String(50), nullable=True)
    quality_id = Column(Integer, nullable=True)
    setting_type = Column(String(50), nullable=True)
    rate_per_carat = Column(Numeric, nullable=True)
    diamond_amount = Column(Numeric, nullable=True)
    created_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, nullable=True)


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
    product_id = Column(String(20), ForeignKey("public.product_master.product_id"), nullable=False)
    image_url = Column(Text, nullable=False)
    created_at = Column(DateTime, nullable=True)
