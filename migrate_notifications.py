import sqlite3

db = sqlite3.connect("blog.db")
columns = {row[1] for row in db.execute('PRAGMA table_info("Notification")')}

if "color" not in columns:
    db.execute("""
        ALTER TABLE "Notification"
        ADD COLUMN color VARCHAR(20) NOT NULL DEFAULT '#4e8ef7'
    """)

if "calender_typ_id" not in columns:
    db.execute("""
        ALTER TABLE "Notification"
        ADD COLUMN calender_typ_id INTEGER
    """)

db.commit()
db.close()
