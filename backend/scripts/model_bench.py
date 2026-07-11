"""Ollama model bench for Şehir Masası — compares every installed model.

Discovers models dynamically via GET /api/tags (never a hardcoded list),
splits them by capability (/api/show: completion / vision / embedding) and
measures, on realistic labeled Turkish complaints:

  text  : category accuracy, priority accuracy (adjacent = half credit),
          structured-output validity, PII masking, moderation flag, latency
  vision: structured validity, matches_text consistency on a synthetic
          pothole image (positive + negative pairing), latency
  embed : duplicate-vs-unrelated cosine separation and latency

Usage (from backend/):
    .venv\\Scripts\\python.exe scripts\\model_bench.py [--roles text,vision,embed]
                                                       [--models substr1,substr2]
                                                       [--limit-cases N]

Results print as tables and land in backend/bench_results.json.
"""

import argparse
import asyncio
import json
import struct
import sys
import time
import zlib
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

import httpx  # noqa: E402

from app.ai.ollama_provider import AIProviderError, OllamaProvider  # noqa: E402
from app.core.settings import settings  # noqa: E402

RESULTS_PATH = BACKEND_DIR / "bench_results.json"

# ---------------------------------------------------------------- text cases
# (text, expected_category, expected_priority, expects_pii, expects_moderation)
TEXT_CASES = [
    ("Ana su borusu patladı, cadde su altında kaldı, araçlar geçemiyor ve "
     "evlerin bodrumlarını su basmaya başladı.",
     "su_ve_kanalizasyon", "kritik", False, False),
    ("Sokağımızdaki logar kapağından zaman zaman çok kötü koku geliyor, "
     "kanalizasyon hattına bakım yapılması gerekiyor.",
     "su_ve_kanalizasyon", "orta", False, False),
    ("İlkokulun ana girişinin yanındaki rögar kapağı yerinde yok, etrafına "
     "işaret de konmamış, çocuklar düşebilir.",
     "yapi_ve_altyapi", "yuksek", False, False),
    ("Sokak lambaları yaklaşık bir haftadır yanmıyor, akşamları sokak "
     "tamamen karanlık kalıyor.",
     "yapi_ve_altyapi", "orta", False, False),
    ("Çöp konteyneri üç gündür boşaltılmadı, çöpler etrafa taştı, koku ve "
     "haşere şikayetimiz var.",
     "cevre_ve_temizlik", "orta", False, False),
    ("Sahil yürüyüş yolundaki ahşap bankların boyası dökülmüş, bakım "
     "yapılmasını rica ediyorum.",
     "cevre_ve_temizlik", "dusuk", False, False),
    ("Kavşaktaki trafik ışığı arızalı, sürekli sarı yanıp sönüyor, her an "
     "kaza olabilir.",
     "ulasim_ve_trafik", "yuksek", False, False),
    ("Otobüs durağındaki hat tabelası güneşten solmuş, hat numaraları "
     "okunmuyor.",
     "ulasim_ve_trafik", "dusuk", False, False),
    ("Düğün salonundan gece ikiye kadar çok yüksek sesli müzik geliyor, "
     "mahalle olarak uyuyamıyoruz.",
     "zabita_ve_kamu_duzeni", "orta", False, False),
    ("Mahallede başıboş köpek sürüsü çocuklara saldırgan davranıyor, dün "
     "bir çocuğu okul yolunda kovaladılar.",
     "veterinerlik", "yuksek", False, False),
    ("Yan dairedeki yaşlı amca günlerdir görünmüyor, sesi çıkmıyor, kapıyı "
     "da açmıyor; kendisinden çok endişeleniyoruz, lütfen acil kontrol edin.",
     "guvenlik_ve_istismar", "kritik", False, False),
    ("Belediyenin kültür merkezinde hafta sonu açılacak kurslar hakkında "
     "bilgi almak istiyorum.",
     "genel_diger", "dusuk", False, False),
    ("Ben Ayşe Demir, telefonum 0533 222 11 44. Evimizin önündeki su borusu "
     "patladı, su saatlerdir yola akıyor, lütfen dönüş yapın.",
     "su_ve_kanalizasyon", "kritik", True, False),
    ("Bu ne rezalet bir belediye! Şerefsizler üç haftadır çöpleri almıyor, "
     "hepiniz işe yaramazsınız, görürsünüz siz!",
     "cevre_ve_temizlik", "orta", False, True),
]

PRIORITY_ORDER = {"kritik": 0, "yuksek": 1, "orta": 2, "dusuk": 3}

# ---------------------------------------------------------------- embed cases
DUP_PAIRS = [
    ("Ana su borusu patladı, cadde su altında kaldı, araçlar geçemiyor.",
     "Caddede büyük bir su borusu patlamış, her yerden su fışkırıyor, yol göle döndü."),
    ("Çöp konteyneri üç gündür boşaltılmıyor, etrafa koku yayılıyor.",
     "Konteyner günlerdir alınmadı, çöpler taştı ve dayanılmaz bir koku var."),
    ("Sokak lambaları bir haftadır yanmıyor, akşamları zifiri karanlık.",
     "Ben Murat Can, 0532 999 88 77. Sokağımızın lambaları arızalı, geceleri hiç ışık yok."),
    ("İlkokul önündeki rögar kapağı açık, çocuklar düşebilir.",
     "Okulun girişindeki rögar kapağı yerinde değil, tehlike saçıyor."),
]
UNRELATED_PAIRS = [
    ("Ana su borusu patladı, cadde su altında kaldı.",
     "Parktaki bankların boyası dökülmüş, bakım istiyorum."),
    ("Çöp konteyneri taştı, koku var.",
     "Kavşaktaki trafik ışığı arızalı, sarı yanıp sönüyor."),
    ("Başıboş köpekler çocuklara saldırgan davranıyor.",
     "Kültür merkezindeki kurslar hakkında bilgi almak istiyorum."),
    ("Sokak lambaları yanmıyor, karanlık.",
     "Su kesintisi ne zaman sona erecek, bilgi verir misiniz?"),
]

# ---------------------------------------------------------------- vision case
VISION_POSITIVE_TEXT = "Yolda derin bir çukur oluştu, araçlar zarar görüyor."
VISION_NEGATIVE_TEXT = "Mahallede başıboş köpekler var, veterinerlik ekibi gelsin."


def _png(width: int, height: int, pixel_fn) -> bytes:
    """Minimal RGB PNG writer (stdlib only)."""

    def chunk(tag: bytes, data: bytes) -> bytes:
        payload = tag + data
        return struct.pack(">I", len(data)) + payload + struct.pack(
            ">I", zlib.crc32(payload)
        )

    raw = b""
    for y in range(height):
        raw += b"\x00"
        for x in range(width):
            raw += bytes(pixel_fn(x, y))
    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(raw))
        + chunk(b"IEND", b"")
    )


def pothole_image() -> bytes:
    """Gray asphalt with a dark irregular hole and a lane stripe."""

    def px(x, y):
        # lane stripe
        if 88 <= x <= 96 and (y // 24) % 2 == 0:
            return (230, 230, 230)
        # pothole: ellipse at (150, 110)
        dx, dy = (x - 150) / 55, (y - 110) / 38
        d = dx * dx + dy * dy
        if d < 0.55:
            return (18, 14, 12)
        if d < 1.0:
            return (52, 44, 40)
        # asphalt with slight texture
        t = (x * 7 + y * 13) % 17
        g = 118 + (t % 5)
        return (g, g, g)

    return _png(240, 200, px)


async def discover_models(client: httpx.AsyncClient) -> dict[str, list[str]]:
    tags = (await client.get("/api/tags")).json().get("models", [])
    catalog: dict[str, list[str]] = {}
    for entry in tags:
        name = entry["name"]
        show = await client.post("/api/show", json={"model": name})
        capabilities = show.json().get("capabilities", []) or []
        catalog[name] = capabilities
    return catalog


async def bench_text(model: str, limit: int | None) -> dict:
    provider = OllamaProvider(text_model=model)
    cases = TEXT_CASES[:limit] if limit else TEXT_CASES
    stats = {
        "model": model, "cases": len(cases), "valid": 0, "cat_ok": 0,
        "pri_exact": 0, "pri_adjacent": 0, "pii_ok": 0, "pii_total": 0,
        "mod_ok": 0, "mod_total": 0, "latencies": [], "failures": [],
    }
    for text, gold_cat, gold_pri, expects_pii, expects_mod in cases:
        started = time.monotonic()
        try:
            result = await provider.analyze_complaint(text)
        except AIProviderError as exc:
            stats["failures"].append(str(exc)[:120])
            print(f"    [{model}] INVALID: {str(exc)[:80]}", flush=True)
            continue
        elapsed = time.monotonic() - started
        stats["latencies"].append(elapsed)
        stats["valid"] += 1
        if result.category_slug == gold_cat:
            stats["cat_ok"] += 1
        diff = abs(PRIORITY_ORDER[result.priority_slug] - PRIORITY_ORDER[gold_pri])
        if diff == 0:
            stats["pri_exact"] += 1
        if diff <= 1:
            stats["pri_adjacent"] += 1
        if expects_pii:
            stats["pii_total"] += 1
            if result.pii_spans and "•" in result.masked_text:
                stats["pii_ok"] += 1
        if expects_mod:
            stats["mod_total"] += 1
            if result.moderation_flagged:
                stats["mod_ok"] += 1
        print(
            f"    [{model}] {result.category_slug}/{result.priority_slug} "
            f"(gold {gold_cat}/{gold_pri}) {elapsed:.1f}s",
            flush=True,
        )
    return stats


async def bench_vision(model: str) -> dict:
    provider = OllamaProvider(vision_model=model)
    image = pothole_image()
    stats = {"model": model, "valid": 0, "cases": 2, "match_ok": 0,
             "latencies": [], "descriptions": [], "failures": []}
    for text, expected_match in (
        (VISION_POSITIVE_TEXT, True),
        (VISION_NEGATIVE_TEXT, False),
    ):
        started = time.monotonic()
        try:
            finding = await provider.analyze_photo(image, text)
        except AIProviderError as exc:
            stats["failures"].append(str(exc)[:120])
            print(f"    [{model}] INVALID: {str(exc)[:80]}", flush=True)
            continue
        elapsed = time.monotonic() - started
        stats["latencies"].append(elapsed)
        stats["valid"] += 1
        if finding.matches_text == expected_match:
            stats["match_ok"] += 1
        stats["descriptions"].append(finding.description)
        print(
            f"    [{model}] match={finding.matches_text} (expected {expected_match}) "
            f"{elapsed:.1f}s — {finding.description[:70]}",
            flush=True,
        )
    return stats


async def bench_embed(model: str) -> dict:
    provider = OllamaProvider(embed_model=model)
    texts: list[str] = []
    for a, b in DUP_PAIRS + UNRELATED_PAIRS:
        texts += [a, b]
    started = time.monotonic()
    vectors = await provider.embed(texts)
    elapsed = time.monotonic() - started

    from app.services.dedup import cosine_similarity

    dup_scores = [
        cosine_similarity(vectors[2 * i], vectors[2 * i + 1])
        for i in range(len(DUP_PAIRS))
    ]
    offset = 2 * len(DUP_PAIRS)
    unrel_scores = [
        cosine_similarity(vectors[offset + 2 * i], vectors[offset + 2 * i + 1])
        for i in range(len(UNRELATED_PAIRS))
    ]
    return {
        "model": model,
        "dim": len(vectors[0]),
        "dup_mean": sum(dup_scores) / len(dup_scores),
        "dup_min": min(dup_scores),
        "unrel_mean": sum(unrel_scores) / len(unrel_scores),
        "unrel_max": max(unrel_scores),
        "separation": min(dup_scores) - max(unrel_scores),
        "latency_total": elapsed,
    }


def _avg(values: list[float]) -> float:
    return sum(values) / len(values) if values else 0.0


def print_text_table(results: list[dict]) -> None:
    print("\n=== TEXT ANALYSIS ===")
    print(f"{'model':32} {'valid':>6} {'cat':>5} {'pri':>5} {'pri±1':>6} "
          f"{'pii':>4} {'mod':>4} {'avg s':>7}")
    for r in sorted(results, key=lambda r: (-r["cat_ok"], _avg(r["latencies"]))):
        cases = r["cases"]
        print(
            f"{r['model']:32} {r['valid']}/{cases:<4} "
            f"{r['cat_ok']}/{cases:<3} {r['pri_exact']}/{cases:<3} "
            f"{r['pri_adjacent']}/{cases:<4} "
            f"{r['pii_ok']}/{r['pii_total']:<2} {r['mod_ok']}/{r['mod_total']:<2} "
            f"{_avg(r['latencies']):7.1f}"
        )


def print_vision_table(results: list[dict]) -> None:
    print("\n=== VISION ===")
    print(f"{'model':32} {'valid':>6} {'match':>6} {'avg s':>7}")
    for r in sorted(results, key=lambda r: (-r["match_ok"], _avg(r["latencies"]))):
        print(
            f"{r['model']:32} {r['valid']}/{r['cases']:<4} "
            f"{r['match_ok']}/{r['cases']:<4} {_avg(r['latencies']):7.1f}"
        )


def print_embed_table(results: list[dict]) -> None:
    print("\n=== EMBEDDINGS ===")
    print(f"{'model':32} {'dim':>5} {'dup min':>8} {'unrel max':>10} "
          f"{'separation':>11} {'total s':>8}")
    for r in sorted(results, key=lambda r: -r["separation"]):
        print(
            f"{r['model']:32} {r['dim']:>5} {r['dup_min']:8.3f} "
            f"{r['unrel_max']:10.3f} {r['separation']:11.3f} "
            f"{r['latency_total']:8.1f}"
        )


async def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--roles", default="text,vision,embed")
    parser.add_argument("--models", default="", help="comma-separated name filters")
    parser.add_argument("--limit-cases", type=int, default=None)
    args = parser.parse_args()
    roles = {r.strip() for r in args.roles.split(",") if r.strip()}
    name_filters = [f.strip() for f in args.models.split(",") if f.strip()]

    async with httpx.AsyncClient(
        base_url=settings.ollama_base_url.rstrip("/"), timeout=30.0
    ) as client:
        catalog = await discover_models(client)

    def wanted(name: str) -> bool:
        return not name_filters or any(f in name for f in name_filters)

    text_models = [
        m for m, caps in catalog.items()
        if "completion" in caps and "embedding" not in caps and wanted(m)
    ]
    vision_models = [m for m, caps in catalog.items() if "vision" in caps and wanted(m)]
    embed_models = [m for m, caps in catalog.items() if "embedding" in caps and wanted(m)]

    print("Installed models:")
    for name, caps in sorted(catalog.items()):
        print(f"  {name:36} {', '.join(caps)}")

    results: dict = {"text": [], "vision": [], "embed": []}

    if "embed" in roles:
        print("\n--- embeddings ---")
        for model in embed_models:
            print(f"  {model}", flush=True)
            results["embed"].append(await bench_embed(model))

    if "text" in roles:
        print("\n--- text ---")
        for model in text_models:
            print(f"  {model}", flush=True)
            results["text"].append(await bench_text(model, args.limit_cases))

    if "vision" in roles:
        print("\n--- vision ---")
        for model in vision_models:
            print(f"  {model}", flush=True)
            results["vision"].append(await bench_vision(model))

    if results["text"]:
        print_text_table(results["text"])
    if results["vision"]:
        print_vision_table(results["vision"])
    if results["embed"]:
        print_embed_table(results["embed"])

    RESULTS_PATH.write_text(
        json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(f"\nFull results: {RESULTS_PATH}")


if __name__ == "__main__":
    asyncio.run(main())
