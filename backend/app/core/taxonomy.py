"""Loads and validates shared/domain.json — the single source of truth
for categories, departments, priorities and statuses."""

import json
import re
from functools import lru_cache
from pathlib import Path

from pydantic import BaseModel, field_validator, model_validator

SHARED_DOMAIN_PATH = Path(__file__).resolve().parents[3] / "shared" / "domain.json"

_SLUG_RE = re.compile(r"^[a-z0-9_]+$")


class _SluggedModel(BaseModel):
    slug: str
    label: str
    label_en: str

    @field_validator("slug")
    @classmethod
    def slug_must_be_ascii(cls, v: str) -> str:
        # ASCII slugs by design: Turkish strings must never be case-folded
        if not _SLUG_RE.match(v):
            raise ValueError(f"slug must match {_SLUG_RE.pattern}, got {v!r}")
        return v


class Department(_SluggedModel):
    pass


class Category(_SluggedModel):
    department: str
    default_priority: str | None = None


class Priority(_SluggedModel):
    label_upper: str
    label_upper_en: str
    icon: str
    order: int


class Status(_SluggedModel):
    order: int
    terminal: bool


class Taxonomy(BaseModel):
    version: int
    categories: list[Category]
    departments: list[Department]
    priorities: list[Priority]
    statuses: list[Status]

    @model_validator(mode="after")
    def check_integrity(self) -> "Taxonomy":
        for group_name in ("categories", "departments", "priorities", "statuses"):
            slugs = [item.slug for item in getattr(self, group_name)]
            if len(slugs) != len(set(slugs)):
                raise ValueError(f"duplicate slugs in {group_name}: {slugs}")

        department_slugs = {d.slug for d in self.departments}
        priority_slugs = {p.slug for p in self.priorities}
        for category in self.categories:
            if category.department not in department_slugs:
                raise ValueError(
                    f"category {category.slug!r} references unknown department "
                    f"{category.department!r}"
                )
            if (
                category.default_priority is not None
                and category.default_priority not in priority_slugs
            ):
                raise ValueError(
                    f"category {category.slug!r} references unknown priority "
                    f"{category.default_priority!r}"
                )
        return self


@lru_cache(maxsize=1)
def load_taxonomy(path: Path = SHARED_DOMAIN_PATH) -> Taxonomy:
    """Load and validate the shared domain config; raises on any drift."""
    if not path.is_file():
        raise FileNotFoundError(f"shared domain config not found: {path}")
    data = json.loads(path.read_text(encoding="utf-8"))
    return Taxonomy.model_validate(data)


def status_slugs() -> set[str]:
    return {s.slug for s in load_taxonomy().statuses}


def category_slugs() -> set[str]:
    return {c.slug for c in load_taxonomy().categories}


def category_department(slug: str) -> str | None:
    for c in load_taxonomy().categories:
        if c.slug == slug:
            return c.department
    return None


def department_label(slug: str) -> str:
    for d in load_taxonomy().departments:
        if d.slug == slug:
            return d.label
    return slug


def department_label(slug: str | None) -> str | None:
    for d in load_taxonomy().departments:
        if d.slug == slug:
            return d.label
    return None


def priority_order() -> dict[str, int]:
    """Slug → sort order (kritik first), for urgency-sorted queues."""
    return {p.slug: p.order for p in load_taxonomy().priorities}


def status_label(slug: str, locale: str = "tr") -> str:
    for s in load_taxonomy().statuses:
        if s.slug == slug:
            return s.label_en if locale == "en" else s.label
    return slug
