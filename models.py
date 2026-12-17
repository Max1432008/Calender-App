# models.py
from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, create_engine, Table, Boolean
from sqlalchemy.orm import relationship, sessionmaker
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime, timezone

# Basis-Klasse für Tabellen
Base = declarative_base()

# Engine erstellen
engine = create_engine("sqlite:///blog.db", echo=True)

# --- Models ---
class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    username = Column(String(50), unique=True, nullable=False)
    name = Column(String(50), unique=True, nullable=False)

    email = Column(String(120), unique=True, nullable=False)
    confirmation_token= Column(String(6), unique=True, nullable=True)
    email_confirmed = Column(Boolean, default=False)
    is_active = Column(Boolean, default=False)
    

    password_hash = Column(String(128), nullable=False)
    color_theme = Column(String(20), default="dark")
    background_color = Column(String(50), default="ozean")
    profil_cover = Column(Text)

    # Beziehung zu Events

    events = relationship("Event", back_populates="user")
    kalender_typen = relationship("Calender_typ", secondary="calender_shared", back_populates="shared_with")
    owned_calendars = relationship(
        "Calender_typ",
        back_populates="user",
        foreign_keys="Calender_typ.user_id",
    )

    notifications = relationship(
        "Notification",
        foreign_keys="Notification.user_id",
        back_populates="user"
    )

    sent_notifications = relationship(
        "Notification",
        foreign_keys="Notification.sender_id",
        back_populates="sender"
    )

class Event(Base):
    __tablename__ = "Event"
    id = Column(Integer, primary_key=True)

    title = Column(String(200), nullable=False)
    place = Column(String(200), nullable=False)     #Standort wo das standfindet
    #* Speicherung der Zeit (mit berücksitigung von mehreren Tagen)
    hole_day = Column(Boolean, nullable=False)
    day_start = Column(DateTime, nullable=False)
    day_end = Column(DateTime, nullable=False)
    repeat = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)
    #
    calender_typ_id = Column(Integer, ForeignKey("Calender_typ.id"))
    calender_typ = relationship("Calender_typ", back_populates="events")

    user_id = Column(Integer, ForeignKey("users.id"))
    user = relationship("User", back_populates="events")


# Zwischentabelle
calender_shared = Table(
    "calender_shared",
    Base.metadata,
    Column("calender_typ_id", Integer, ForeignKey("Calender_typ.id"), primary_key=True),
    Column("user_id", Integer, ForeignKey("users.id"), primary_key=True)

)


class Calender_typ(Base):
    __tablename__ = "Calender_typ"
    id = Column(Integer, primary_key=True)
    titel = Column(String(200), nullable=False)
    color = Column(String(20), nullable=False)   # echte Spalte, z.B. "#4e8ef7"
    shared_with = relationship("User", secondary="calender_shared", back_populates="kalender_typen")
    events = relationship("Event", back_populates="calender_typ")
    user_id = Column(Integer, ForeignKey("users.id"))
    user = relationship("User", back_populates="owned_calendars", foreign_keys=[user_id])
    aktiv = Column(Boolean, default=True)  # Neue Spalte für den Aktivitätsstatus


class Notification(Base):
    __tablename__ = "Notification"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    user = relationship(
    "User",
    foreign_keys=[user_id],
    back_populates="notifications"
)
    sender_id = Column(Integer, ForeignKey("users.id"))
    sender = relationship(
        "User",
        foreign_keys=[sender_id],
        back_populates="sent_notifications"
    )
    calender_typ_id = Column(Integer, ForeignKey("Calender_typ.id"))
    
    title = Column(String(200), nullable=False)
    message = Column(String(200), nullable=False)
    color = Column(String(20), nullable=False, default="#4e8ef7")
    type = Column(String(200), nullable=False)
    create_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    is_read = Column(Boolean, nullable=False, default=False)
    
    
    # Alle empfangenen Nachrichten
    #* user.notifications

    # Alle verschickten Nachrichten
    #* user.sent_notifications

    # Absender einer Nachricht
    #* notification.sender.username

    # Empfänger einer Nachricht
    #* notification.user.username

class NotificationType:
    CALENDAR_SHARED = "calendar_shared"
    EVENT_CREATED = "event_created"
    EVENT_UPDATED = "event_updated"
    EVENT_DELETED = "event_deleted"



# Session erstellen
Session = sessionmaker(bind=engine)
session = Session()

# Tabellen erstellen
Base.metadata.create_all(engine)

