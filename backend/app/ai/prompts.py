"""Loads app/config/prompts.yaml and renders prompt templates."""

from functools import lru_cache
from pathlib import Path
from typing import TYPE_CHECKING

import yaml

from app.core.taxonomy import load_taxonomy

if TYPE_CHECKING:
    from app.ai.provider import ComplaintAnalysis

PROMPTS_PATH = Path(__file__).resolve().parents[1] / "config" / "prompts.yaml"

# Short Turkish scope hints per category, used inside the classify prompt.
_CATEGORY_HINTS = {
    "guvenlik_ve_istismar": "can güvenliği, şiddet, istismar, ihmal, acil müdahale gerektiren insan durumları",
    "yapi_ve_altyapi": "yol, kaldırım, asfalt, çukur, rögar kapağı, aydınlatma direği, bina/altyapı hasarı, park ekipmanı",
    "su_ve_kanalizasyon": "su borusu patlağı, su kesintisi, kanalizasyon, logar taşması, su kaçağı, taşkın",
    "cevre_ve_temizlik": "çöp, konteyner, koku, haşere, moloz, park-bahçe bakımı, çevre kirliliği",
    "ulasim_ve_trafik": "toplu taşıma, durak, trafik işaretleri/ışıkları, otopark, kavşak düzeni",
    "zabita_ve_kamu_duzeni": "gürültü, seyyar satıcı, izinsiz işgal, dilencilik, kamu düzeni ihlalleri",
    "veterinerlik": "sokak hayvanları, ısırık/saldırı riski, hayvan sağlığı, kısırlaştırma talepleri",
    "genel_diger": "diğer kategorilere girmeyen genel talep ve şikayetler",
}

_PRIORITY_HINTS = {
    "kritik": "anlık can/mal güvenliği tehdidi, geniş etki, acil ekip gerektirir",
    "yuksek": "ciddi risk veya hassas grup etkisi var ama anlık hayati tehdit yok",
    "orta": "hizmet aksaması/birikmiş sorun; planlı müdahale yeterli",
    "dusuk": "estetik, bakım veya bilgilendirme talebi; güvenlik etkisi minimal",
}


@lru_cache(maxsize=1)
def _load() -> dict[str, str]:
    return yaml.safe_load(PROMPTS_PATH.read_text(encoding="utf-8"))


def _categories_block() -> str:
    lines = []
    for category in load_taxonomy().categories:
        hint = _CATEGORY_HINTS.get(category.slug, "")
        lines.append(f'- "{category.slug}" ({category.label}): {hint}')
    return "\n".join(lines)


def _priorities_block() -> str:
    lines = []
    for priority in load_taxonomy().priorities:
        hint = _PRIORITY_HINTS.get(priority.slug, "")
        lines.append(f'- "{priority.slug}" ({priority.label}): {hint}')
    return "\n".join(lines)


def _classify_base() -> str:
    return _load()["classify_base"].format(
        categories=_categories_block(), priorities=_priorities_block()
    )


def classify_system_prompt() -> str:
    """Full analysis: shared classification rules + masking/moderation rules."""
    return _classify_base().rstrip() + "\n" + _load()["classify_full_rules"]


def preview_system_prompt() -> str:
    """Live preview: the shared classification rules only — same LLM, smaller
    output, so the form feedback lands faster."""
    return _classify_base()


def classify_user_prompt(text: str, photo_notes: list[str] | None = None) -> str:
    notes_block = ""
    if photo_notes:
        prefix = _load()["classify_photo_notes_prefix"].rstrip()
        joined = "\n".join(f"- {note}" for note in photo_notes)
        notes_block = f"\n{prefix}\n{joined}"
    return _load()["classify_user"].format(text=text, photo_notes=notes_block)


def verify_system_prompt() -> str:
    return _load()["verify_system"].format(
        categories=_categories_block(), priorities=_priorities_block()
    )


def verify_user_prompt(text: str, analysis: "ComplaintAnalysis") -> str:
    return _load()["verify_user"].format(
        text=text,
        category_slug=analysis.category_slug,
        priority_slug=analysis.priority_slug,
        confidence=analysis.confidence,
        reasoning=analysis.reasoning,
        moderation_flagged="evet" if analysis.moderation_flagged else "hayır",
        masked_text=analysis.masked_text,
    )


def photo_system_prompt() -> str:
    return _load()["photo_system"]


def photo_user_prompt(complaint_text: str) -> str:
    return _load()["photo_user"].format(complaint_text=complaint_text)


_LANGUAGE_NAMES = {"tr": "Turkish", "en": "English"}


def translate_system_prompt(target_lang: str) -> str:
    """On-demand free-text translation into the reader's language."""
    language = _LANGUAGE_NAMES.get(target_lang, "English")
    return _load()["translate_system"].format(target_language=language)
