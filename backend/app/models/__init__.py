"""ORM models — importing this package registers every table on Base.metadata."""

from app.models.analysis import AIAnalysis
from app.models.complaint import Complaint, DuplicateGroup, ReferenceCounter
from app.models.embedding import ComplaintEmbedding
from app.models.event import ComplaintEvent
from app.models.media import MediaFile
from app.models.notification import Notification
from app.models.translation import Translation
from app.models.user import User, UserRole

__all__ = [
    "AIAnalysis",
    "Complaint",
    "ComplaintEmbedding",
    "ComplaintEvent",
    "DuplicateGroup",
    "MediaFile",
    "Notification",
    "ReferenceCounter",
    "Translation",
    "User",
    "UserRole",
]
