"""Shared schema field types.

SQLite hands back naive datetimes; serializing them without a timezone
makes browsers interpret UTC values as local time. Every datetime that
leaves the API goes through this annotated type so it is always
timezone-aware UTC (serialized with a Z/+00:00 suffix).
"""

from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator

from app.core.timeutil import ensure_utc

UtcDateTime = Annotated[datetime, AfterValidator(ensure_utc)]
