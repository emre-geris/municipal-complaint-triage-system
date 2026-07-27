from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select

from app.api.deps import CurrentUser, DbSession
from app.core.login_guard import login_rate_limiter
from app.core.security import create_access_token, hash_password, verify_password
from app.core.settings import settings
from app.models import User
from app.schemas.auth import (
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    UserOut,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_session_cookie(
    response: Response, user: User, remember: bool = False
) -> None:
    expires_hours = (
        settings.remember_expires_days * 24 if remember else settings.jwt_expires_hours
    )
    token = create_access_token(user.id, user.role, expires_hours)
    response.set_cookie(
        key=settings.auth_cookie_name,
        value=token,
        max_age=expires_hours * 3600,
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
        path="/",
    )


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
async def register(body: RegisterRequest, response: Response, db: DbSession) -> User:
    existing = await db.scalar(select(User).where(User.email == body.email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu e-posta adresi zaten kayıtlı.",
        )
    existing_tckn = await db.scalar(
        select(User).where(User.tc_kimlik_no == body.tc_kimlik_no)
    )
    if existing_tckn is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Bu TC kimlik numarası zaten kayıtlı.",
        )
    user = User(
        email=body.email,
        tc_kimlik_no=body.tc_kimlik_no,
        full_name=body.full_name,
        phone=body.phone,
        password_hash=hash_password(body.password),
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    _set_session_cookie(response, user)
    return user


@router.post("/login", response_model=UserOut)
async def login(body: LoginRequest, response: Response, db: DbSession) -> User:
    identifier = body.identifier.strip()
    retry_after = login_rate_limiter.retry_after(identifier)
    if retry_after is not None:
        minutes = max(1, round(retry_after / 60))
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=(
                "Çok fazla başarısız giriş denemesi. "
                f"Lütfen {minutes} dakika sonra tekrar deneyin."
            ),
            headers={"Retry-After": str(retry_after)},
        )
    if "@" in identifier:
        lookup = User.email == identifier
    else:
        lookup = User.tc_kimlik_no == identifier
    user = await db.scalar(select(User).where(lookup))
    if user is None or not verify_password(user.password_hash, body.password):
        login_rate_limiter.record_failure(identifier)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-posta/TC kimlik no veya şifre hatalı.",
        )
    login_rate_limiter.record_success(identifier)
    _set_session_cookie(response, user, remember=body.remember)
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(response: Response) -> None:
    response.delete_cookie(settings.auth_cookie_name, path="/")


@router.get("/me", response_model=UserOut)
async def me(user: CurrentUser) -> User:
    return user


@router.patch("/me", response_model=UserOut)
async def update_me(
    body: ProfileUpdateRequest, user: CurrentUser, db: DbSession
) -> User:
    user.phone = body.phone
    await db.commit()
    await db.refresh(user)
    return user
