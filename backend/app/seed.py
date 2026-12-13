"""Creates (or promotes) the admin account from ADMIN_EMAIL / ADMIN_PASSWORD at startup."""
from sqlalchemy.orm import Session

from app.config import ADMIN_EMAIL, ADMIN_PASSWORD
from app.models import User
from app.security import hash_password


def ensure_admin(db: Session) -> None:
    if not ADMIN_EMAIL or not ADMIN_PASSWORD:
        return
    email = ADMIN_EMAIL.lower()
    user = db.query(User).filter(User.email == email).first()
    if user is None:
        db.add(User(name="Admin", email=email, password_hash=hash_password(ADMIN_PASSWORD), role="admin"))
    else:
        user.role = "admin"
    db.commit()
