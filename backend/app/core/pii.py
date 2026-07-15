"""KVKK display maskers for contact fields (prototype mask style:
'M••••• Y.', '05•• ••• •• 26'). The real values are returned only by the
audited staff contact-reveal endpoint."""

import re


def mask_name(full_name: str) -> str:
    words = full_name.split()
    if not words:
        return full_name
    masked = [word[0] + "•" * max(len(word) - 1, 1) for word in words[:-1]]
    masked.append(words[-1][0] + ".")
    return " ".join(masked)


def mask_phone(phone: str | None) -> str | None:
    if not phone:
        return None
    digits = re.sub(r"\D", "", phone)
    if len(digits) < 5:
        return "•" * len(digits)
    masked = digits[:2] + "•" * (len(digits) - 4) + digits[-2:]
    if len(masked) == 11:
        # Prototype grouping: 05•• ••• •• 26
        return f"{masked[:4]} {masked[4:7]} {masked[7:9]} {masked[9:]}"
    return masked


def mask_email(email: str) -> str:
    local, _, domain = email.partition("@")
    if not domain:
        return email
    return (local[0] if local else "") + "•••@" + domain
