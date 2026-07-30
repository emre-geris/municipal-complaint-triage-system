"""Backend message catalog + per-request locale.

User-facing API text (HTTPException ``detail`` and Pydantic validator
messages) is resolved through :func:`t`, which reads a request-scoped locale
set from the ``Accept-Language`` header by :class:`LocaleMiddleware`. Turkish
stays the default/source language; English is the parallel translation.

The prompts in ``prompts.yaml`` are intentionally *not* in this catalog — they
instruct the LLM and stay Turkish regardless of the reader's language.
"""

from __future__ import annotations

from contextvars import ContextVar

SUPPORTED_LOCALES = ("tr", "en")
DEFAULT_LOCALE = "tr"

_locale_ctx: ContextVar[str] = ContextVar("request_locale", default=DEFAULT_LOCALE)

# key -> {locale: template}. Templates use str.format named fields.
MESSAGES: dict[str, dict[str, str]] = {
    # notifications (rendered in the reader's locale at read time)
    "notif.status.resolved": {
        "tr": "{ref} numaralı şikayetiniz çözüldü. Çözümü yeterli bulmazsanız {days} gün içinde itiraz edebilirsiniz.",
        "en": "Your complaint {ref} has been resolved. If the resolution is insufficient, you can object within {days} days.",
    },
    "notif.status.rejected": {
        "tr": "{ref} numaralı şikayetiniz reddedildi. Gerekçe: {reason}",
        "en": "Your complaint {ref} was rejected. Reason: {reason}",
    },
    "notif.status.closed": {
        "tr": "{ref} numaralı şikayetiniz kapatıldı.",
        "en": "Your complaint {ref} has been closed.",
    },
    "notif.status.updated": {
        "tr": "{ref} numaralı şikayetinizin durumu güncellendi: {status}.",
        "en": "The status of your complaint {ref} was updated: {status}.",
    },
    "notif.analysis_done": {
        "tr": "{ref} numaralı şikayetiniz değerlendirildi ve ilgili müdürlüğe yönlendirildi.",
        "en": "Your complaint {ref} was assessed and routed to the relevant department.",
    },
    "notif.objection_expired": {
        "tr": "{ref} numaralı şikayetinizin itiraz süresi doldu ve kaydınız kapatıldı.",
        "en": "The objection window for your complaint {ref} has closed and it has been closed.",
    },
    "notif.objection_filed": {
        "tr": "{ref} numaralı şikayet için vatandaş itirazı: çözüm yeterli bulunmadı.",
        "en": "Citizen objection on complaint {ref}: the resolution was found insufficient.",
    },
    # generic / system
    "system.internal_error": {
        "tr": "Sunucuda beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar deneyin.",
        "en": "An unexpected server error occurred. Please try again later.",
    },
    # session / authorization (deps.py)
    "session.missing": {
        "tr": "Oturum bulunamadı, lütfen giriş yapın.",
        "en": "No session found, please sign in.",
    },
    "session.expired": {
        "tr": "Oturumunuzun süresi doldu, lütfen tekrar giriş yapın.",
        "en": "Your session has expired, please sign in again.",
    },
    "session.user_not_found": {
        "tr": "Kullanıcı bulunamadı, lütfen tekrar giriş yapın.",
        "en": "User not found, please sign in again.",
    },
    "session.staff_required": {
        "tr": "Bu işlem için personel yetkisi gereklidir.",
        "en": "This action requires staff privileges.",
    },
    # auth routes + validators
    "auth.email_taken": {
        "tr": "Bu e-posta adresi zaten kayıtlı.",
        "en": "This email address is already registered.",
    },
    "auth.tckn_taken": {
        "tr": "Bu TC kimlik numarası zaten kayıtlı.",
        "en": "This national ID (TC) is already registered.",
    },
    "auth.too_many_attempts": {
        "tr": "Çok fazla başarısız giriş denemesi. Lütfen {minutes} dakika sonra tekrar deneyin.",
        "en": "Too many failed sign-in attempts. Please try again in {minutes} minutes.",
    },
    "auth.invalid_credentials": {
        "tr": "E-posta/TC kimlik no veya şifre hatalı.",
        "en": "Email/national ID or password is incorrect.",
    },
    "auth.invalid_tckn": {
        "tr": "Geçerli bir TC kimlik numarası giriniz.",
        "en": "Please enter a valid national ID (TC).",
    },
    "auth.password_too_short": {
        "tr": "Şifre en az 8 karakter olmalıdır.",
        "en": "Password must be at least 8 characters.",
    },
    "auth.name_required": {
        "tr": "Ad Soyad boş olamaz.",
        "en": "Full name cannot be empty.",
    },
    # complaints (service + routes + validators)
    "complaint.not_found": {
        "tr": "Şikayet bulunamadı.",
        "en": "Complaint not found.",
    },
    "complaint.daily_limit": {
        "tr": "Günlük şikayet limitine ulaştınız. Lütfen yarın tekrar deneyin.",
        "en": "You have reached the daily complaint limit. Please try again tomorrow.",
    },
    "complaint.duplicate_warning": {
        "tr": "Bu şikayeti zaten ilettiniz ({reference}). Yine de göndermek istiyorsanız onaylayın.",
        "en": "You have already submitted this complaint ({reference}). Confirm if you still want to send it.",
    },
    "complaint.text_too_short": {
        "tr": "Şikayet metni en az 10 karakter olmalıdır.",
        "en": "The complaint text must be at least 10 characters.",
    },
    "complaint.rating_range": {
        "tr": "Puan 1 ile 5 arasında olmalıdır.",
        "en": "The rating must be between 1 and 5.",
    },
    "complaint.objection_note_required": {
        "tr": "İtiraz gerekçesi boş olamaz.",
        "en": "The objection reason cannot be empty.",
    },
    "complaint.rate_owner_only": {
        "tr": "Puanlama yalnızca şikayet sahibi tarafından yapılabilir.",
        "en": "Only the complaint owner can rate it.",
    },
    "complaint.rate_only_resolved": {
        "tr": "Yalnızca çözülen şikayetler puanlanabilir.",
        "en": "Only resolved complaints can be rated.",
    },
    "complaint.already_rated": {
        "tr": "Bu şikayeti zaten puanladınız.",
        "en": "You have already rated this complaint.",
    },
    "complaint.objection_owner_only": {
        "tr": "İtiraz yalnızca şikayet sahibi tarafından yapılabilir.",
        "en": "Only the complaint owner can object.",
    },
    "complaint.objection_only_resolved": {
        "tr": "İtiraz yalnızca 'Çözüldü' durumundaki şikayetler için yapılabilir.",
        "en": 'Objections can only be raised for complaints in the "Resolved" status.',
    },
    "complaint.objection_already_used": {
        "tr": "Bu şikayet için itiraz hakkınızı zaten kullandınız.",
        "en": "You have already used your right to object for this complaint.",
    },
    "complaint.objection_expired": {
        "tr": "İtiraz süresi doldu. Şikayet kapatılmıştır.",
        "en": "The objection window has closed. The complaint is now closed.",
    },
    # AI preview validator (ai.py)
    "ai.preview_text_too_short": {
        "tr": "Önizleme için metin en az 10 karakter olmalıdır.",
        "en": "The preview text must be at least 10 characters.",
    },
    # status transitions (status.py)
    "status.invalid": {
        "tr": "Geçersiz durum değeri.",
        "en": "Invalid status value.",
    },
    "status.cannot_revert_received": {
        "tr": "Şikayet 'Alındı' durumuna geri alınamaz.",
        "en": 'The complaint cannot be reverted to the "Received" status.',
    },
    "status.terminal_locked": {
        "tr": "Kapatılmış veya reddedilmiş şikayet güncellenemez.",
        "en": "A closed or rejected complaint cannot be updated.",
    },
    "status.already_in_status": {
        "tr": "Şikayet zaten bu durumda.",
        "en": "The complaint is already in this status.",
    },
    "status.rejection_reason_required": {
        "tr": "Reddetme işlemi için gerekçe zorunludur.",
        "en": "A reason is required to reject.",
    },
    # media (service + routes)
    "media.max_files": {
        "tr": "En fazla {max} fotoğraf yükleyebilirsiniz.",
        "en": "You can upload at most {max} photos.",
    },
    "media.invalid_type": {
        "tr": "Yalnızca JPEG, PNG veya WebP görselleri yükleyebilirsiniz.",
        "en": "You can only upload JPEG, PNG or WebP images.",
    },
    "media.too_large": {
        "tr": "Fotoğraf boyutu en fazla {max} MB olabilir.",
        "en": "Each photo can be at most {max} MB.",
    },
    "media.owner_only": {
        "tr": "Fotoğraf yalnızca şikayet sahibi tarafından eklenebilir.",
        "en": "Only the complaint owner can add photos.",
    },
    "media.file_not_found": {
        "tr": "Dosya bulunamadı.",
        "en": "File not found.",
    },
    # notifications
    "notification.not_found": {
        "tr": "Bildirim bulunamadı.",
        "en": "Notification not found.",
    },
    # stats
    "stats.invalid_period": {
        "tr": "Geçersiz dönem. Kullanılabilir: 30d, 90d, all.",
        "en": "Invalid period. Available: 30d, 90d, all.",
    },
    # AI service availability (ai.py)
    "ai.service_not_ready": {
        "tr": "Yapay zekâ servisi şu anda hazır değil.",
        "en": "The AI service is not ready right now.",
    },
    "ai.service_unavailable": {
        "tr": "Yapay zekâ analizi şu anda yanıt veremiyor.",
        "en": "AI analysis cannot respond right now.",
    },
    # tracking
    "tracking.not_found": {
        "tr": "Bu referans numarasına ait şikayet bulunamadı.",
        "en": "No complaint found for this reference number.",
    },
    # staff console actions (staff.py)
    "staff.invalid_category": {
        "tr": "Geçersiz kategori.",
        "en": "Invalid category.",
    },
    "staff.category_terminal_locked": {
        "tr": "Kapatılmış veya reddedilmiş şikayetin kategorisi değiştirilemez.",
        "en": "The category of a closed or rejected complaint cannot be changed.",
    },
    "staff.tags_terminal_locked": {
        "tr": "Kapatılmış veya reddedilmiş şikayetin etiketleri değiştirilemez.",
        "en": "The tags of a closed or rejected complaint cannot be changed.",
    },
    "staff.secondary_needs_classified": {
        "tr": "İlgili kategori eklemek için önce şikayet sınıflandırılmalıdır.",
        "en": "The complaint must be classified before related categories can be added.",
    },
    "staff.max_secondary": {
        "tr": "En fazla {max} ilgili kategori eklenebilir.",
        "en": "At most {max} related categories can be added.",
    },
    "staff.route_needs_category": {
        "tr": "Yönlendirme için önce kategori ataması gereklidir.",
        "en": "A category must be assigned before routing.",
    },
    "staff.already_routed": {
        "tr": "Şikayet zaten yönlendirilmiş.",
        "en": "The complaint has already been routed.",
    },
    "staff.no_moderation_flag": {
        "tr": "Bu şikayet için moderasyon işareti bulunmuyor.",
        "en": "There is no moderation flag on this complaint.",
    },
    "staff.no_duplicate_group": {
        "tr": "Şikayetin mükerrer grubu bulunmuyor.",
        "en": "The complaint has no duplicate group.",
    },
    "staff.group_already_merged": {
        "tr": "Grup zaten birleştirilmiş.",
        "en": "The group is already merged.",
    },
    "staff.reanalyze_terminal_locked": {
        "tr": "Kapatılmış veya reddedilmiş şikayet yeniden analiz edilemez.",
        "en": "A closed or rejected complaint cannot be re-analyzed.",
    },
}


def resolve_locale(accept_language: str | None) -> str:
    """Pick a supported locale from an ``Accept-Language`` header value.

    Only the primary subtag of each entry is considered (``en-US`` -> ``en``);
    quality weights are honored in order. Falls back to the default locale.
    """
    if not accept_language:
        return DEFAULT_LOCALE
    parsed: list[tuple[float, str]] = []
    for part in accept_language.split(","):
        token = part.strip()
        if not token:
            continue
        tag, _, params = token.partition(";")
        primary = tag.strip().split("-")[0].lower()
        quality = 1.0
        if params.strip().startswith("q="):
            try:
                quality = float(params.strip()[2:])
            except ValueError:
                quality = 1.0
        if primary in SUPPORTED_LOCALES:
            parsed.append((quality, primary))
    if not parsed:
        return DEFAULT_LOCALE
    parsed.sort(key=lambda item: item[0], reverse=True)
    return parsed[0][1]


def set_request_locale(locale: str) -> None:
    _locale_ctx.set(locale if locale in SUPPORTED_LOCALES else DEFAULT_LOCALE)


def get_request_locale() -> str:
    return _locale_ctx.get()


def t(key: str, **params: object) -> str:
    """Resolve a catalog message in the current request locale (params via format)."""
    locale = _locale_ctx.get()
    entry = MESSAGES.get(key)
    if entry is None:
        return key
    template = entry.get(locale) or entry.get(DEFAULT_LOCALE) or key
    if params:
        try:
            return template.format(**params)
        except (KeyError, IndexError):
            return template
    return template
