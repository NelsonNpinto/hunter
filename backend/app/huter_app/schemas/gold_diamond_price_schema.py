from pydantic import BaseModel
from enum import Enum
class DiamondQualitySellingPriceEnum(str, Enum):
    EF_VVS_10 = "sellingPrice10"
    EF_VVS_11 = "sellingPrice11"
    EF_VVS_VS_12 = "sellingPrice12"
    EF_VS_14 = "sellingPrice14"
    GH_VVS_16 = "sellingPrice16"
    GH_VVS_VS_18 = "sellingPrice18"
    GH_SI_22 = "sellingPrice22"

class DiamondPricingRequest(BaseModel):
    size_mm: float
    quality: DiamondQualitySellingPriceEnum
    pieces: int 

class DiamondPricingResponse(BaseModel):
    size_mm: float
    quality: DiamondQualitySellingPriceEnum
    sieve_size: str
    pointer: str
    price: float