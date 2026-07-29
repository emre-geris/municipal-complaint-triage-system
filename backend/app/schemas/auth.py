from pydantic import BaseModel, ConfigDict, EmailStr, field_serializer, field_validator

from app.core.i18n import t
from app.core.tckn import is_valid_tckn, mask_tckn
from app.schemas.types import UtcDateTime


class RegisterRequest(BaseModel):
    email: EmailStr
    tc_kimlik_no: str
    password: str
    full_name: str
    phone: str | None = None

    @field_validator("tc_kimlik_no")
    @classmethod
    def tckn_valid(cls, v: str) -> str:
        v = v.strip()
        if not is_valid_tckn(v):
            raise ValueError(t("auth.invalid_tckn"))
        return v

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError(t("auth.password_too_short"))
        return v

    @field_validator("full_name")
    @classmethod
    def full_name_not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError(t("auth.name_required"))
        return v.strip()


class LoginRequest(BaseModel):
    # E-posta or TCKN, decided by shape (contains "@" vs 11 digits)
    identifier: str
    password: str
    # "Beni hatırla" — extends the session cookie/JWT lifetime
    remember: bool = False


class ProfileUpdateRequest(BaseModel):
    phone: str | None = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    tc_kimlik_no: str | None
    full_name: str
    phone: str | None
    role: str
    created_at: UtcDateTime

    @field_serializer("tc_kimlik_no")
    def serialize_tckn(self, value: str | None) -> str | None:
        # The raw TCKN never leaves the API (KVKK); display form only
        return mask_tckn(value) if value else None
