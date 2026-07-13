"""Turkish national identity number (TCKN) validation and masking.

The checksum algorithm is public: for digits d1..d11,
  d10 = ((d1+d3+d5+d7+d9) * 7 - (d2+d4+d6+d8)) % 10
  d11 = (d1+...+d10) % 10
and d1 must not be 0.
"""


def is_valid_tckn(value: str) -> bool:
    if len(value) != 11 or not value.isdigit() or value[0] == "0":
        return False
    digits = [int(ch) for ch in value]
    d10 = (sum(digits[0:9:2]) * 7 - sum(digits[1:8:2])) % 10
    d11 = sum(digits[:10]) % 10
    return digits[9] == d10 and digits[10] == d11


def complete_tckn(prefix9: str) -> str:
    """Append the two check digits to a 9-digit prefix (seed/test helper)."""
    if len(prefix9) != 9 or not prefix9.isdigit() or prefix9[0] == "0":
        raise ValueError("TCKN prefix must be 9 digits and not start with 0")
    digits = [int(ch) for ch in prefix9]
    d10 = (sum(digits[0:9:2]) * 7 - sum(digits[1:8:2])) % 10
    d11 = (sum(digits) + d10) % 10
    return prefix9 + str(d10) + str(d11)


def mask_tckn(value: str) -> str:
    """KVKK display form: first two and last two digits visible."""
    if len(value) != 11:
        return value
    return value[:2] + "•" * 7 + value[9:]
