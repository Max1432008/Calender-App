from flask import Flask, render_template, url_for, session, redirect, send_from_directory,jsonify
from auth import auth
from models import User, engine, Notification
from kalender import kalender
from send_mail import send_mail
from place import place
from profil import profil
from ai_chat import ai_chat
from sqlalchemy.orm import sessionmaker
from datetime import timedelta


Session = sessionmaker(bind=engine)

app = Flask(__name__)
app.secret_key = "dev"
app.permanent_session_lifetime = timedelta(hours=1)

app.register_blueprint(auth)
app.register_blueprint(kalender)
app.register_blueprint(profil)
app.register_blueprint(send_mail)
app.register_blueprint(place)
app.register_blueprint(ai_chat)

@app.route("/")
def index():
    return render_template("login.html")

@app.route("/register")
def registrieren():

    return render_template("register.html")


@app.route("/month-look")
def Calender_app():
    db_session = Session()

    user_id = session.get("user_id")

    if user_id is None:
        return redirect(url_for("index"))
    user = db_session.query(User).filter_by(id=user_id).first()

    if user is None:
        session.clear()
        return redirect(url_for("index"))

    return render_template("month-look.html")


@app.route("/week-look")
def Week_look():
    db_session = Session()

    user_id = session.get("user_id")

    if user_id is None:
        return redirect(url_for("index"))
    user = db_session.query(User).filter_by(id=user_id).first()

    if user is None:
        session.clear()
        return redirect(url_for("index"))

    return render_template("week-look.html")


@app.route("/year-look")
def Year_look():
    db_session = Session()

    user_id = session.get("user_id")

    if user_id is None:
        return redirect(url_for("index"))
    user = db_session.query(User).filter_by(id=user_id).first()

    if user is None:
        session.clear()
        return redirect(url_for("index"))

    return render_template("year-look.html")


@app.route("/service-worker.js")
def service_worker():
    return send_from_directory("static/js", "service-worker.js")


@app.route("/logout")
def logout():

    session.pop("user_id", None)  # Löscht die user_id aus der Session

    return redirect(url_for("index"))



@app.route("/all_db_data")
def all_db_data():
    db_session = Session()

    try:
        notifications = db_session.query(Notification).all()

        for notification in notifications:
            print(
                notification.id,
                notification.user_id,
                notification.sender_id,
                notification.message,
                notification.type,
                notification.is_read,
            )

        return f"{len(notifications)} Benachrichtigungen in der Server-Konsole ausgegeben."
    finally:
        db_session.close()


@app.route("/get-users", methods=["GET"])
def get_users():
    db_session = Session()

    try:
        users = db_session.query(User).order_by(User.name).all()

        return jsonify({
            "success": True,
            "users": [
                {
                    "id": user.id,
                    "name": user.name,
                    "email": user.email,
                }
                for user in users
            ],
        })
    except Exception as error:
        db_session.rollback()
        return jsonify({"success": False, "error": str(error)}), 500
    finally:
        db_session.close()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5004, debug=True)
