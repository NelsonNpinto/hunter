from fastapi import APIRouter, Depends, HTTPException, Query
from math import ceil
from sqlalchemy import MetaData, Table, func, select
from sqlalchemy.exc import NoSuchTableError
from sqlalchemy.orm import Session

from app.huter_app.core.database import get_db


router = APIRouter()


def _pick_first_col(table: Table, candidates: tuple[str, ...]):
    for c in candidates:
        if hasattr(table.c, c):
            return getattr(table.c, c)
    return None


def _get_product_images_table(db: Session) -> Table | None:
    bind = db.get_bind()
    metadata = MetaData()
    for name in ("product_images", "product_image", "product_master_images", "product_master_image"):
        try:
            return Table(name, metadata, autoload_with=bind)
        except NoSuchTableError:
            continue
    return None


def _fetch_images_by_product_id(db: Session, image_table: Table, product_ids: list[str]) -> dict[str, list[str]]:
    if not product_ids:
        return {}

    # Expecting at least: product_id + image_url (common naming)
    if not hasattr(image_table.c, "product_id"):
        return {}

    url_col = None
    for candidate in ("image_url", "url", "image", "image_path"):
        if hasattr(image_table.c, candidate):
            url_col = getattr(image_table.c, candidate)
            break
    if url_col is None:
        return {}

    rows = (
        db.execute(
            select(image_table.c.product_id, url_col).where(image_table.c.product_id.in_(product_ids))
        )
        .mappings()
        .all()
    )

    images_by_id: dict[str, list[str]] = {}
    for r in rows:
        pid = str(r["product_id"]) if r.get("product_id") is not None else ""
        if not pid:
            continue
        images_by_id.setdefault(pid, []).append(r.get(url_col.key))
    return images_by_id


@router.get("/products")
def get_products(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    table = Table("product_master", MetaData(), autoload_with=db.get_bind())
    total = db.execute(select(func.count()).select_from(table)).scalar_one()
    offset = (page - 1) * page_size

    result = (
        db.execute(select(table).offset(offset).limit(page_size))
        .mappings()
        .all()
    )

    items = [dict(row) for row in result]

    image_table = _get_product_images_table(db)
    if image_table is not None:
        product_ids: list[str] = []
        if hasattr(table.c, "product_id"):
            product_ids = [str(item.get("product_id")) for item in items if item.get("product_id") is not None]

        images_by_id = _fetch_images_by_product_id(db, image_table, product_ids)
        for item in items:
            pid = item.get("product_id")
            key = str(pid) if pid is not None else ""
            item["images"] = images_by_id.get(key, [])

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": ceil(total / page_size) if page_size else 0,
    }


@router.get("/products/{product_id}")
def get_product(product_id: str, db: Session = Depends(get_db)):
    table = Table("product_master", MetaData(), autoload_with=db.get_bind())
    result = (
        db.execute(select(table).where(table.c.product_id == product_id))
        .mappings()
        .first()
    )   

    print("========")
    print(result)
    print("========")

    if not result:
        raise HTTPException(status_code=404, detail="Product not found")

    item = dict(result)

    image_table = _get_product_images_table(db)
    if image_table is not None:
        product_id_str = str(product_id)
        images_result = (
            db.execute(select(image_table.c.image_url).where(image_table.c.product_id == product_id_str))
            .scalars()
            .all()
        )
        item["images"] = list(images_result)

    return item



@router.get("/product_variants/{product_id}")
def get_product_variants(
    product_id: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    table = Table("product_variant", MetaData(), autoload_with=db.get_bind())
    base_query = table.c.product_id == product_id
    total = (
        db.execute(select(func.count()).select_from(table).where(base_query))
        .scalar_one()
    )
    offset = (page - 1) * page_size

    result = (
        db.execute(
            select(table)
            .where(base_query)
            .offset(offset)
            .limit(page_size)
        )
        .mappings()
        .all()
    )

    items = [dict(row) for row in result]

    variant_key_col = _pick_first_col(table, ("variant_sku", "variantSku", "variant_id", "variantId", "sku"))
    if variant_key_col is not None and items:
        variant_keys = [
            str(item.get(variant_key_col.key))
            for item in items
            if item.get(variant_key_col.key) is not None
        ]

        if variant_keys:
            vsd_table = Table("variant_sku_diamond", MetaData(), autoload_with=db.get_bind())
            vsd_rows = (
                db.execute(select(vsd_table).where(vsd_table.c.variant_sku.in_(variant_keys)))
                .mappings()
                .all()
            )
            vsd_by_variant: dict[str, list[dict]] = {}
            diamond_ids_set: set[str] = set()
            for r in vsd_rows:
                r_dict = dict(r)
                vsku = r_dict.get("variant_sku")
                did = r_dict.get("diamond_id")
                if vsku is None:
                    continue
                vsd_by_variant.setdefault(str(vsku), []).append(r_dict)
                if did is not None:
                    diamond_ids_set.add(str(did))

            # diamond_ids = list(diamond_ids_set)
            # diamond_detail_by_id: dict[str, dict] = {}
            # if diamond_ids:
            #     diamond_table = Table("diamond_master", MetaData(), autoload_with=db.get_bind())
            #     diamond_rows = (
            #         db.execute(select(diamond_table).where(diamond_table.c.diamond_id.in_(diamond_ids)))
            #         .mappings()
            #         .all()
            #     )
            #     for d in diamond_rows:
            #         did = d.get("diamond_id")
            #         if did is not None:
            #             diamond_detail_by_id[str(did)] = dict(d)

            for item in items:
                vkey = item.get(variant_key_col.key)
                vkey_str = str(vkey) if vkey is not None else ""
                vsd_list = vsd_by_variant.get(vkey_str, [])
                lines: list[dict] = []
                for vsd_row in vsd_list:
                    did = vsd_row.get("diamond_id")
                    did_str = str(did) if did is not None else ""
                    lines.append(
                        {
                            "variant_sku_diamond": vsd_row,
                            # "diamond_detail": diamond_detail_by_id.get(did_str) if did_str else None,
                        }
                    )
                item["diamond_line"] = lines

                selling_price = float(item.get("selling_price") or 0.0)
                diamond_amount_total = float(sum((float(r.get("diamond_amount") or 0.0) for r in vsd_list)))
                item["final_variant_price"] = float(selling_price + diamond_amount_total)

    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": ceil(total / page_size) if page_size else 0,
    }



@router.get("/product_variant/{variant_sku}")
def get_product_variant(variant_sku: str, db: Session = Depends(get_db)):
    table = Table("product_variant", MetaData(), autoload_with=db.get_bind())
    base_query = table.c.variant_sku == variant_sku

    result = db.execute(select(table).where(base_query)).mappings().first()
    if not result:
        raise HTTPException(status_code=404, detail="Product variant not found")

    item = dict(result)

    selling_price = float(item.get("selling_price") or 0.0)
    labour_charge = float(item.get("labour_charge") or 0.0)
    vsd_table = Table("variant_sku_diamond", MetaData(), autoload_with=db.get_bind())
    vsd_rows = (
        db.execute(select(vsd_table).where(vsd_table.c.variant_sku == variant_sku))
        .mappings()
        .all()
    )

    vsd_list = [dict(r) for r in vsd_rows]
    # diamond_ids = list({str(r.get("diamond_id")) for r in vsd_list if r.get("diamond_id") is not None})
    # diamond_detail_by_id: dict[str, dict] = {}
    # if diamond_ids:
    #     diamond_table = Table("diamond_master", MetaData(), autoload_with=db.get_bind())
    #     diamond_rows = (
    #         db.execute(select(diamond_table).where(diamond_table.c.diamond_id.in_(diamond_ids)))
    #         .mappings()
    #         .all()
    #     )
    #     for d in diamond_rows:
    #         did = d.get("diamond_id")
    #         if did is not None:
    #             diamond_detail_by_id[str(did)] = dict(d)

    diamond_amount_total = float(sum((float(r.get("diamond_amount") or 0.0) for r in vsd_list)))

    lines: list[dict] = []
    for vsd_row in vsd_list:
        did = vsd_row.get("diamond_id")
        did_str = str(did) if did is not None else ""
        lines.append(
            {
                "variant_sku_diamond": vsd_row,
                # "diamond_detail": diamond_detail_by_id.get(did_str) if did_str else None,
            }
        )
    item["diamond_line"] = lines
    item["final_variant_price"] = float(selling_price+ labour_charge + diamond_amount_total)

    return item

