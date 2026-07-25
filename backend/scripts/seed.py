"""Idempotent demo seed — the prototype's nine demo complaints on the real schema.

Usage (from backend/):
    .venv\\Scripts\\python.exe scripts\\seed.py

Creates demo accounts (password for all: SehirMasasi1!):
    vatandas@demo.tr (citizen), personel@demo.tr (staff), admin@demo.tr (admin)
plus one citizen account per prototype reporter. Categories/priorities/
reasonings are seeded fixtures mirroring the prototype's demo data; real
complaints are classified by the LLM pipeline (M3), never by seeds.
"""

import asyncio
import sys
from datetime import timedelta
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from sqlalchemy import select  # noqa: E402

from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from app.core.database import SessionLocal  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.core.tckn import complete_tckn  # noqa: E402
from app.core.timeutil import utc_now  # noqa: E402
from app.models import (  # noqa: E402
    AIAnalysis,
    Complaint,
    ComplaintEvent,
    ReferenceCounter,
    User,
    UserRole,
)
from app.models.event import EVENT_CREATED, EVENT_STATUS_CHANGE  # noqa: E402

DEMO_PASSWORD = "SehirMasasi1!"

ACCOUNTS = [
    ("vatandas@demo.tr", "Demo Vatandaş", UserRole.CITIZEN, "0530 000 00 01"),
    ("personel@demo.tr", "Demo Personel", UserRole.STAFF, "0530 000 00 02"),
    ("admin@demo.tr", "Demo Yönetici", UserRole.ADMIN, "0530 000 00 03"),
]

# Prototype DATA (c1-c9) mapped onto the product-brief taxonomy.
# (reporter, phone, ref, minutes_ago, status, category, priority, confidence,
#  text, full_text, loc, lat, lon, reasoning, signals)
COMPLAINTS = [
    (
        "Mehmet Y.", "0532 411 78 26", "ŞKT-2026-0188", 12, "alindi",
        "su_ve_kanalizasyon", "kritik", 96,
        "Halaskargazi Caddesi üzerinde ana su borusu patladı. Su yola taşıyor, "
        "asfaltta gözle görülür bir çökme var. Araçlar zorlukla geçiyor, kaza riski yüksek.",
        "Halaskargazi Cad. No:48, Şişli", 41.0519, 28.9872,
        "Metindeki 'boru patladı' ve 'yol çökmeye başladı' ifadeleri altyapı hasarı "
        "ile birlikte can ve mal güvenliği riski gösteriyor. Konum ana arter "
        "olduğundan etki alanı geniş. Bu nedenle kategori Su/Kanalizasyon, aciliyet "
        "Kritik olarak değerlendirildi.",
        ["boru patladı", "yol çökme", "ana cadde"],
    ),
    (
        "Zeynep A.", "0505 213 90 41", "ŞKT-2026-0186", 54, "islemde",
        "yapi_ve_altyapi", "kritik", 91,
        "Kısıklı Caddesi üzerindeki aydınlatma direği dün geceki fırtınada eğildi. "
        "Kablolar kaldırım hizasına kadar sarkmış durumda, çocuklar bu yoldan okula gidiyor.",
        "Kısıklı Cad., Üsküdar", 41.0284, 29.0673,
        "'Sarkan kablo' elektrik çarpması riski, 'okul yolu' hassas grup teması "
        "taşıyor. Fiziksel tehlike + çocukların maruziyeti birleşince aciliyet "
        "Kritik seviyesine yükseltildi.",
        ["kablo sarkıyor", "direk eğildi", "okul yolu"],
    ),
    (
        "Hasan K.", "0543 622 18 75", "ŞKT-2026-0184", 120, "alindi",
        "yapi_ve_altyapi", "yuksek", 89,
        "Fatih'teki ilkokulun ana girişinin hemen yanındaki rögar kapağı yerinde yok. "
        "Etrafına geçici bir işaret de konmamış.",
        "Fevzipaşa Cad., Fatih — ilkokul önü", 41.0186, 28.9394,
        "'Rögar kapağı açık' düşme riski sinyali; okul önü konumu riski artırıyor "
        "ancak anlık hayati tehdit (trafik akışı, elektrik vb.) tespit edilmediği "
        "için Yüksek olarak sınıflandırıldı.",
        ["rögar kapağı", "okul önü"],
    ),
    (
        "Elif S.", "0507 845 33 12", "ŞKT-2026-0181", 240, "islemde",
        "yapi_ve_altyapi", "yuksek", 84,
        "Göztepe 60. Yıl Parkı çocuk oyun alanındaki salıncaklardan birinin zinciri "
        "kopmuş, keskin demir uç açıkta duruyor. Alan hâlâ kullanımda.",
        "Göztepe 60. Yıl Parkı, Kadıköy", 40.9757, 29.0614,
        "Oyun ekipmanında 'kopmuş zincir' ve 'keskin uç' yaralanma riski "
        "oluşturuyor. Alanın aktif kullanımı aciliyeti artırıyor; bölgesel etki "
        "sınırlı olduğu için Yüksek.",
        ["zincir kopmuş", "demir uç", "çocuk oyun alanı"],
    ),
    (
        "Ali R.", "0536 977 24 58", "ŞKT-2026-0179", 420, "islemde",
        "cevre_ve_temizlik", "orta", 93,
        "Bahar Sokak köşesindeki çöp konteyneri üç gündür alınmıyor. Çöpler etrafa "
        "taşmış durumda, koku ve haşere şikayeti var.",
        "Bahar Sk. köşesi, Esentepe — Şişli", 41.0682, 29.0007,
        "'Üç gündür boşaltılmıyor' hizmet aksaması, 'koku ve haşere' halk sağlığı "
        "teması. Anlık güvenlik riski yok; biriken etki nedeniyle Orta seviye uygun "
        "görüldü.",
        ["üç gündür", "taşıyor", "haşere"],
    ),
    (
        "Fatma D.", "0542 118 65 09", "ŞKT-2026-0176", 540, "alindi",
        "yapi_ve_altyapi", "orta", 88,
        "Gül Sokak boyunca dört sokak lambası yaklaşık bir haftadır yanmıyor. "
        "Akşamları sokak tamamen karanlık kalıyor.",
        "Gül Sk., Çamlıca — Üsküdar", 41.0212, 29.0705,
        "Aydınlatma arızası güvenlik hissini etkiliyor ancak aktif bir tehlike "
        "unsuru (sarkan kablo vb.) belirtilmemiş. Süreklilik ('bir haftadır') "
        "nedeniyle Orta seviye atandı.",
        ["lamba yanmıyor", "bir haftadır", "karanlık"],
    ),
    (
        "Ayşe T.", "0555 301 47 83", "ŞKT-2026-0173", 1440, "cozuldu",
        "yapi_ve_altyapi", "orta", 90,
        "Sağlık ocağına giden kaldırımda taşlar yer yer yerinden çıkmış. Yaşlılar "
        "ve bebek arabası kullananlar için zorlayıcı.",
        "İstasyon Cad., Bakırköy", 40.9797, 28.8730,
        "'Kaldırım taşları çıkmış' erişilebilirlik sorunu; sağlık ocağı güzergâhı "
        "hassasiyeti artırıyor. Düşme riski düşük-orta düzeyde olduğu için Orta "
        "seçildi.",
        ["kaldırım taşı", "sağlık ocağı", "bebek arabası"],
    ),
    (
        "Murat E.", "0533 764 92 30", "ŞKT-2026-0169", 2880, "alindi",
        "cevre_ve_temizlik", "dusuk", 95,
        "Caddebostan sahil yürüyüş yolundaki ahşap bankların boyası büyük ölçüde "
        "dökülmüş, bazılarında kıymık riski var.",
        "Caddebostan sahil yolu, Kadıköy", 40.9634, 29.0601,
        "Estetik ve bakım talebi; güvenlik riski minimal. Planlı bakım kapsamında "
        "ele alınabileceği için Düşük öncelik atandı.",
        ["boya dökülmüş", "bakım"],
    ),
    (
        "Kerem B.", "0530 456 71 19", "ŞKT-2026-0165", 4320, "cozuldu",
        "ulasim_ve_trafik", "dusuk", 71,
        "Üsküdar Meydanı durağındaki hat tabelası güneşten solmuş, hat numaraları "
        "okunamıyor.",
        "Üsküdar Meydanı durağı", 41.0255, 29.0152,
        "Bilgilendirme eksikliği; güvenlik etkisi yok. Güven skoru görece düşük "
        "çünkü metin 'Ulaşım' ile 'Zabıta' kategorileri arasında belirsizlik "
        "taşıyor — personel kontrolü önerilir.",
        ["tabela solmuş", "okunmuyor"],
    ),
]

# Citizen ratings on the resolved demo complaints (Raporlar satisfaction card)
SEED_RATINGS = {"ŞKT-2026-0173": 4, "ŞKT-2026-0165": 5}

# Related (secondary) departments for genuinely multi-department demo rows.
# The burst-main complaint also damages the road (Yapı/Altyapı) and blocks
# traffic (Ulaşım/Trafik) — informational tags, primary routing stays Su/Kanal.
SEED_SECONDARY = {"ŞKT-2026-0188": ["yapi_ve_altyapi", "ulasim_ve_trafik"]}

CATEGORY_DEPARTMENTS = {
    "guvenlik_ve_istismar": "sosyal_hizmetler",
    "yapi_ve_altyapi": "fen_isleri",
    "su_ve_kanalizasyon": "su_ve_kanalizasyon_md",
    "cevre_ve_temizlik": "temizlik_isleri",
    "ulasim_ve_trafik": "ulasim_hizmetleri",
    "zabita_ve_kamu_duzeni": "zabita",
    "veterinerlik": "veteriner_isleri",
    "genel_diger": "beyaz_masa",
}

SEED_MODEL_NAME = "seed-fixture"


def _slugify_email(name: str) -> str:
    mapping = str.maketrans("çğıöşüÇĞİÖŞÜ ", "cgiosucgiosu.")
    return name.translate(mapping).lower().rstrip(".") + "@demo.tr"


def _demo_tckn(email: str) -> str:
    """Deterministic checksum-valid synthetic TCKN derived from the email."""
    import zlib

    prefix = 100_000_000 + zlib.crc32(email.encode("utf-8")) % 899_999_999
    return complete_tckn(str(prefix))


def _run_migrations() -> None:
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    command.upgrade(cfg, "head")


async def _ensure_user(session, email, full_name, role, phone) -> User:
    user = await session.scalar(select(User).where(User.email == email))
    if user is None:
        user = User(
            email=email,
            tc_kimlik_no=_demo_tckn(email),
            full_name=full_name,
            phone=phone,
            role=role.value if isinstance(role, UserRole) else role,
            password_hash=hash_password(DEMO_PASSWORD),
        )
        session.add(user)
        await session.flush()
        print(f"  + user {email} ({user.role})")
    elif user.tc_kimlik_no is None:
        user.tc_kimlik_no = _demo_tckn(email)  # backfill pre-TCKN rows
    return user


async def seed() -> None:
    async with SessionLocal() as session:
        for email, name, role, phone in ACCOUNTS:
            await _ensure_user(session, email, name, role, phone)

        now = utc_now()
        created_count = 0
        for (
            reporter, phone, reference, minutes_ago, status, category, priority,
            confidence, text, address, lat, lon, reasoning, signals,
        ) in COMPLAINTS:
            exists = await session.scalar(
                select(Complaint).where(Complaint.reference == reference)
            )
            if exists is not None:
                if exists.rating is None and reference in SEED_RATINGS:
                    exists.rating = SEED_RATINGS[reference]  # backfill older seeds
                if exists.secondary_categories is None and reference in SEED_SECONDARY:
                    exists.secondary_categories = SEED_SECONDARY[reference]
                continue
            owner = await _ensure_user(
                session, _slugify_email(reporter), reporter, UserRole.CITIZEN, phone
            )
            created_at = now - timedelta(minutes=minutes_ago)
            complaint = Complaint(
                reference=reference,
                user_id=owner.id,
                text=text,
                masked_text=text,  # demo texts carry no PII
                status=status,
                category_slug=category,
                priority_slug=priority,
                department_slug=CATEGORY_DEPARTMENTS[category],
                secondary_categories=SEED_SECONDARY.get(reference),
                ai_confidence=confidence,
                analysis_status="completed",
                lat=lat,
                lon=lon,
                address=address,
                created_at=created_at,
                updated_at=created_at,
                resolved_at=(now - timedelta(minutes=minutes_ago // 3))
                if status == "cozuldu"
                else None,
                rating=SEED_RATINGS.get(reference),
            )
            session.add(complaint)
            await session.flush()
            session.add(
                AIAnalysis(
                    complaint_id=complaint.id,
                    model_name=SEED_MODEL_NAME,
                    category_slug=category,
                    priority_slug=priority,
                    department_slug=CATEGORY_DEPARTMENTS[category],
                    secondary_categories=SEED_SECONDARY.get(reference),
                    confidence=confidence,
                    reasoning=reasoning,
                    signals=signals,
                    masked_text=text,
                    created_at=created_at,
                )
            )
            session.add(
                ComplaintEvent(
                    complaint_id=complaint.id,
                    actor_user_id=owner.id,
                    event_type=EVENT_CREATED,
                    payload={"status": "alindi"},
                    created_at=created_at,
                )
            )
            if status in ("islemde", "cozuldu"):
                session.add(
                    ComplaintEvent(
                        complaint_id=complaint.id,
                        event_type=EVENT_STATUS_CHANGE,
                        payload={"from": "alindi", "to": "islemde"},
                        created_at=created_at + timedelta(minutes=15),
                    )
                )
            if status == "cozuldu":
                session.add(
                    ComplaintEvent(
                        complaint_id=complaint.id,
                        event_type=EVENT_STATUS_CHANGE,
                        payload={"from": "islemde", "to": "cozuldu"},
                        created_at=now - timedelta(minutes=minutes_ago // 3),
                    )
                )
            created_count += 1
            print(f"  + complaint {reference} ({status})")

        # Keep the reference sequence clear of the seeded demo numbers
        counter = await session.get(ReferenceCounter, 2026)
        if counter is None:
            session.add(ReferenceCounter(year=2026, counter=200))
        elif counter.counter < 200:
            counter.counter = 200

        await session.commit()
        print(f"Seed complete: {created_count} new complaints.")


if __name__ == "__main__":
    _run_migrations()
    asyncio.run(seed())
