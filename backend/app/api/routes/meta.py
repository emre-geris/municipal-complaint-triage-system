from fastapi import APIRouter

from app.core.taxonomy import Taxonomy, load_taxonomy

router = APIRouter(prefix="/meta", tags=["meta"])


@router.get("/taxonomy", response_model=Taxonomy)
async def get_taxonomy() -> Taxonomy:
    return load_taxonomy()
