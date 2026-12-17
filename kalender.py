

from flask import Blueprint, request, jsonify, session as flask_session
from models import Session, Calender_typ, Event, User, Notification, NotificationType, calender_shared
from datetime import datetime
from sqlalchemy import delete

kalender = Blueprint("kalender", __name__)

def _parse_event_datetimes(event_data):
    all_day = event_data.get("hole_day", False)
    start_date = event_data.get("day_start")
    end_date = event_data.get("day_end")
    start_time = event_data.get("time_start") or ("00:00" if all_day else "")
    end_time = event_data.get("time_end") or ("00:00" if all_day else "")

    if not start_date or not end_date:
        raise ValueError("Start- und Enddatum sind erforderlich.")
    if not start_time or not end_time:
        raise ValueError("Bei Terminen mit Uhrzeit sind Start- und Endzeit erforderlich.")

    day_start = datetime.strptime(f"{start_date} {start_time}", "%Y-%m-%d %H:%M")
    day_end = datetime.strptime(f"{end_date} {end_time}", "%Y-%m-%d %H:%M")
    return all_day, day_start, day_end


@kalender.route("/save-new-kalender", methods=["POST"])
def save_new_kalender():
    user_id = flask_session.get("user_id")
    db_session = Session()


    data = request.get_json(silent=True) or {}

    print("REGISTER:", data)

    kalender_data = data.get("kalender_data")

    if not kalender_data:
        return jsonify({
            "success": False,
            "error": "Keine Kalenderdaten"
        })


    
    neuer_kalender = Calender_typ(
            user_id=user_id,
            titel=kalender_data["name"],
            color=kalender_data["color"],
            aktiv=kalender_data["aktiv"]
        )

    email = kalender_data.get("shared_with")
    shared_user = None

    if email:
        shared_user = db_session.query(User).filter_by(email=email).first()
        if shared_user:
            neuer_kalender.shared_with.append(shared_user)


    db_session.add(neuer_kalender)
    if shared_user:
        sender = db_session.query(User).filter_by(id=user_id).first()
        if sender:
            save_notification(shared_user, neuer_kalender, sender, db_session)
    db_session.commit()
    db_session.close()


    return jsonify({
        "success": True,
        "message": f"Kalender gespeichert: {kalender_data['name']}"
    })



@kalender.route("/update-kalender-aktiv", methods=["POST"])
def update_kalender_aktiv():
    user_id = flask_session.get("user_id")
    db_session = Session()

    data = request.get_json(silent=True) or {}
    kalender_id = data.get("kalender_id")
    aktiv = data.get("aktiv")

    if kalender_id is None or not isinstance(aktiv, bool):
        db_session.close()
        return jsonify({
            "success": False,
            "error": "Kalender-ID oder Aktiv-Status fehlt"

        }), 400

    kalender = db_session.query(Calender_typ).filter(
        Calender_typ.id == kalender_id,
        (
            (Calender_typ.user_id == user_id)
            | Calender_typ.shared_with.any(User.id == user_id)
        )
    ).first()

    if not kalender:
        db_session.close()
        return jsonify({"success": False, "error": "Kalender nicht gefunden"})

    
    kalender.aktiv = aktiv

    db_session.commit()
    db_session.close()

    return jsonify({"success": True, "aktiv": aktiv})








@kalender.route("/update-kalender", methods=["PUT"])
def update_kalender():
    from sqlalchemy import text

    user_id = flask_session.get("user_id")
    db_session = Session()

    data = request.get_json(silent=True) or {}
    kalender_data = data.get("kalender_data")

    if not kalender_data:
        db_session.close()
        return jsonify({"success": False, "error": "Keine Kalenderdaten"})

    kalender = db_session.query(Calender_typ).filter(
        Calender_typ.id == kalender_data["id"],
        (
            (Calender_typ.user_id == user_id)
            | Calender_typ.shared_with.any(User.id == user_id)
        )
    ).first()
    if not kalender:
        db_session.close()
        return jsonify({"success": False, "error": "Kalender nicht gefunden"})

    db_session.execute(
        text("""
            DELETE FROM calender_shared
            WHERE calender_typ_id = :kalender_id
            AND rowid NOT IN (
                SELECT MIN(rowid)
                FROM calender_shared
                WHERE calender_typ_id = :kalender_id
                GROUP BY user_id
            )
        """),
        {"kalender_id": kalender.id},
    )
    db_session.expire(kalender, ["shared_with"])

    kalender.titel = kalender_data["name"]
    kalender.color = kalender_data["color"]

    emails = [
        e.strip()
        for e in (kalender_data.get("shared_with") or "").split(",")
        if e.strip()
    ]

    neue_shared_user = db_session.query(User).filter(
        User.email.in_(emails)
    ).all() if emails else []

    existing_shared_ids = {shared_user.id for shared_user in kalender.shared_with}
    sender = db_session.query(User).filter_by(id=user_id).first()
    if not sender:
        db_session.close()
        return jsonify({"success": False, "error": "Absender nicht gefunden"})

    for shared_user in neue_shared_user:
        if shared_user.id not in existing_shared_ids:
            save_notification(shared_user, kalender, sender, db_session)

    kalender.shared_with = neue_shared_user
    db_session.commit()
    db_session.close()

    return jsonify({"success": True, "message": "Kalender aktualisiert"})



def save_notification(shared_user, kalender, sender, db_session):
    print("Benachrichtigung speichern")
    message = f"Kalender „{kalender.titel}“ wurde mit dir geteilt."

    new_notification = Notification(
        user_id = shared_user.id,
        sender_id = sender.id,
        calender_typ_id=kalender.id,
        message = message,
        title = kalender.titel,
        color = kalender.color,
        type = NotificationType.CALENDAR_SHARED,
        is_read = False
    )

    db_session.add(new_notification)



@kalender.route("/get-notifications")
def get_notifications():
    user_id = flask_session.get("user_id")
    if not user_id:
        return jsonify({"success": False, "error": "Nicht angemeldet"}), 401

    db_session = Session()

    notifications = db_session.query(Notification).filter_by(
        user_id=user_id,
        is_read=False
    ).order_by(Notification.create_at.desc()).all()

    daten = []

    for notification in notifications:
        daten.append({
            "id": notification.id,
            "message": notification.message,
            "create_at": notification.create_at.isoformat(),
            "color": notification.color,
            "title": notification.title,
            "type": notification.type,
            "sender": notification.sender.username if notification.sender else "Unbekannt",
            "create_at": notification.create_at.isoformat(),
            "is_read": notification.is_read
        })

    db_session.close()

    return jsonify({
        "success": True,
        "notifications": daten
    })



@kalender.route("/share-kalender", methods=["POST"])
def share_kalender():
    user_id = flask_session.get("user_id")
    db_session = Session()

    data = request.get_json(silent=True) or {}

    kalender_id = data.get("kalender_id")
    other_user_email = data.get("email")

    if not kalender_id:
        db_session.close()
        return jsonify({"success": False, "error": "Keine Kalender-ID"})

    kalender = db_session.query(Calender_typ).filter_by(id=kalender_id, user_id=user_id).first()
    shared_user = db_session.query(User).filter_by(email=other_user_email).first()
    sender = db_session.query(User).filter_by(id=user_id).first()

    if kalender and shared_user and sender:
        if shared_user.id not in {user.id for user in kalender.shared_with}:
            kalender.shared_with.append(shared_user)
            save_notification(shared_user, kalender, sender, db_session)
        db_session.commit()
        db_session.close()
        return jsonify({"success": True, "message": "Kalender geteilt"})

    db_session.close()
    return jsonify({
        "success": False,
        "error": "Kalender oder User nicht gefunden",
        "message": "Kalender oder User nicht gefunden"
    })


@kalender.route(
    "/check-notification/<int:notification_id>",
    methods=["PATCH"]
)
def check_notification(notification_id):
    user_id = flask_session.get("user_id")
    if not user_id:
        return jsonify({"success": False, "error": "Nicht angemeldet"}), 401

    db_session = Session()
    try:
        notification = db_session.query(Notification).filter_by(
            id=notification_id,
            user_id=user_id
        ).first()


        if not notification:
            return jsonify({
                "success": False,
                "error": "Benachrichtigung nicht gefunden"
            }), 404

        notification.is_read = True
        db_session.commit()

        return jsonify({"success": True, "message": "Benachrichtigung als gelesen markiert"})
    except Exception:
        db_session.rollback()
        raise
    finally:
        db_session.close()

        



@kalender.route(
    "/delete-notification/<int:notification_id>",
    methods=["DELETE"]
)
def delete_notification(notification_id):
    user_id = flask_session.get("user_id")
    if not user_id:
        return jsonify({"success": False, "error": "Nicht angemeldet"}), 401

    db_session = Session()
    try:
        notification = db_session.query(Notification).filter_by(
            id=notification_id,
            user_id=user_id
        ).first()

        if not notification:
            return jsonify({
                "success": False,
                "error": "Benachrichtigung nicht gefunden"
            }), 404

        if notification.calender_typ_id is not None:
            db_session.execute(
                delete(calender_shared).where(
                    calender_shared.c.calender_typ_id == notification.calender_typ_id,
                    calender_shared.c.user_id == user_id
                )
            )

        db_session.delete(notification)
        db_session.commit()

        return jsonify({
            "success": True,
            "message": "Benachrichtigung gelöscht"
        })
    finally:
        db_session.close()



@kalender.route("/number-messages")
def number_messages():
    user_id = flask_session.get("user_id")
    if not user_id:
        return jsonify({"success": False, "error": "Nicht angemeldet"}), 401

    db_session = Session()
    try:
        count = db_session.query(Notification).filter(
    Notification.is_read.is_(False),
    Notification.user_id == user_id
).count()
        return jsonify({"success": True, "count": count})
    finally:
        db_session.close()





@kalender.route("/delete-kalender", methods=["POST"])
def delete_kalender():
    from sqlalchemy import text

    user_id = flask_session.get("user_id")
    if not user_id:
        return jsonify({"success": False, "error": "Nicht angemeldet"}), 401

    data = request.get_json(silent=True) or {}
    kalender_id = data.get("kalender_id")

    if not kalender_id:
        return jsonify({"success": False, "error": "Keine Kalender-ID"}), 400

    db_session = Session()

    try:
        # Kalenderdaten direkt aus der Datenbank lesen.
        # Dadurch werden keine SQLAlchemy-Beziehungen geladen.
        kalender_daten = db_session.execute(
            text('SELECT id, user_id FROM "Calender_typ" WHERE id = :kalender_id'),
            {"kalender_id": kalender_id}
        ).mappings().first()

        if kalender_daten is None:
            return jsonify({
                "success": False,
                "error": "Kalender nicht gefunden"
            }), 404

        if str(kalender_daten["user_id"]) == str(user_id):
            # Eigentümer: Verknüpfungen löschen.
            db_session.execute(
                text("""
                    DELETE FROM calender_shared
                    WHERE calender_typ_id = :kalender_id
                """),
                {"kalender_id": kalender_id}
            )

            # Zugehörige Termine löschen.
            db_session.execute(
                text("""
                    DELETE FROM "Event"
                    WHERE calender_typ_id = :kalender_id
                """),
                {"kalender_id": kalender_id}
            )

            # Kalender löschen.
            db_session.execute(
                text("""
                    DELETE FROM "Calender_typ"
                    WHERE id = :kalender_id
                """),
                {"kalender_id": kalender_id}
            )

            message = "Kalender gelöscht"

        else:
            # Bei geteilten Kalendern nur die eigene Freigabe entfernen.
            db_session.execute(
                text("""
                    DELETE FROM calender_shared
                    WHERE calender_typ_id = :kalender_id
                    AND user_id = :user_id
                """),
                {
                    "kalender_id": kalender_id,
                    "user_id": user_id
                }
            )

            message = "Kalender aus deiner Liste entfernt"

        db_session.commit()

        return jsonify({
            "success": True,
            "message": message
        })

    except Exception as error:
        db_session.rollback()
        print("DELETE-KALENDER: Fehler:", repr(error))

        return jsonify({
            "success": False,
            "error": str(error)
        }), 500

    finally:
        db_session.close()

@kalender.route("/get-kalneder-typen")
def get_kaender():
    user_id = flask_session.get("user_id")
    db_session = Session()

    user = db_session.query(User).filter_by(id=user_id).first()
    eigene_kalender = db_session.query(Calender_typ).filter_by(user_id=user_id).all()
    geteilte_kalender = user.kalender_typen if user else []

    alle_kalender = eigene_kalender + [
        k for k in geteilte_kalender
        if k not in eigene_kalender
    ]


    daten = []

    print("USER:", user.email if user else None)
    print("EIGENE:", [(k.id, k.titel) for k in eigene_kalender])
    print("GETEILT:", [(k.id, k.titel) for k in geteilte_kalender])
    print("ALLE:", [(k.id, k.titel) for k in alle_kalender])


    for k in alle_kalender:
        daten.append({
            "id": k.id,
            "titel": k.titel,
            "color": k.color,
            "shared_with": [
                {
                    "id": user.id,
                    "name": user.name,
                    "email": user.email
                }
                for user in k.shared_with
            ],
            "aktiv": k.aktiv
        })

    db_session.close()

    return jsonify({
        "success": True,
        "message": daten
    })





@kalender.route("/save-event", methods=["POST"])
def save_event():
    user_id = flask_session.get("user_id")
    db_session = Session()


    data = request.get_json(silent=True) or {}

    print("REGISTER:", data)

    event_data = data

    if not event_data:
        return jsonify({
            "success": False,
            "error": "Keine Eventdaten"
        })

    try:
        hole_day, day_start, day_end = _parse_event_datetimes(event_data)
    except (TypeError, ValueError) as error:
        return jsonify({"success": False, "error": str(error)}), 400


    neues_event = Event(
        user_id = user_id,
        title=event_data["title"],
        place=event_data["place"],
        hole_day=hole_day,
        day_start=day_start,
        day_end=day_end,
        content=event_data["content"],
        repeat=event_data["repeat"],
        calender_typ_id=event_data["calender_typ_id"],
    )


    db_session.add(neues_event)
    db_session.commit()
    db_session.close()


    return jsonify({
        "success": True,
        "message": "Event gespeichert"
    })




@kalender.route("/update_event_data", methods=["POST"])
def update_event_data():
    user_id = flask_session.get("user_id")
    db_session = Session()


    data = request.get_json(silent=True) or {}

    print("REGISTER:", data)

    event_data = data

    if not event_data:
        return jsonify({
            "success": False,
            "error": "Keine Eventdaten"
        })


    try:
        hole_day, day_start, day_end = _parse_event_datetimes(event_data)
    except (TypeError, ValueError) as error:
        return jsonify({"success": False, "error": str(error)}), 400

    event = db_session.query(Event).filter_by(
    id=event_data["eventId"],
    user_id=user_id
    ).first()

    event.title = event_data["title"]
    event.place = event_data["place"]
    event.hole_day = hole_day
    event.day_start = day_start
    event.day_end=day_end
    event.content=event_data["content"]
    event.repeat=event_data["repeat"]
    event.calender_typ_id=event_data["calender_typ_id"]
    


    db_session.add(event)
    db_session.commit()
    db_session.close()


    return jsonify({
        "success": True,
        "message": "Event gespeichert"
    })





@kalender.route("/get-event-typen")
def get_events():
    user_id = flask_session.get("user_id")
    db_session = Session()

    user = db_session.query(User).filter_by(id=user_id).first()
    eigene_kalender = db_session.query(Calender_typ).filter_by(user_id=user_id).all()
    geteilte_kalender = user.kalender_typen

    alle_ids = [k.id for k in eigene_kalender] + [k.id for k in geteilte_kalender]

    events = db_session.query(Event).filter(Event.calender_typ_id.in_(alle_ids)).all()

    daten = []

    for k in events:
        daten.append({
            "id": k.id,
            "title": k.title,
            "place": k.place,
            "hole_day": k.hole_day,
            "day_start": k.day_start.isoformat(),
            "day_end": k.day_end.isoformat(),
            "calender_typ_id": k.calender_typ_id,
            "content": k.content,
            "repeat": k.repeat,
            "color": k.calender_typ.color if k.calender_typ else None,
        })    
    db_session.close()


    return jsonify({
        "success": True,
        "message": daten
    })










@kalender.route("/delete-event", methods=["POST"])
def delete_event():
    user_id = flask_session.get("user_id")
    db_session = Session()

    data = request.get_json(silent=True) or {}

    print("REGISTER:", data)

    event_id = data.get("eventId")

    if not event_id:
        db_session.close()
        return jsonify({
            "success": False,
            "error": "Keine Event-ID"
        })

    event = db_session.query(Event).filter_by(
        id=event_id,
        user_id=user_id
    ).first()

    if not event:
        db_session.close()
        return jsonify({
            "success": False,
            "error": "Event nicht gefunden"
        })

    db_session.delete(event)
    db_session.commit()
    db_session.close()

    return jsonify({
        "success": True,
        "message": "Event gelöscht"
    })






