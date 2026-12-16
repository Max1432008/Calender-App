import sqlite3

db = sqlite3.connect("blog.db")
columns = {row[1] for row in db.execute('PRAGMA table_info("Notification")')}

if "title" not in columns:
    db.execute("""
        ALTER TABLE "Notification"
        ADD COLUMN title VARCHAR(200) NOT NULL DEFAULT 'Benachrichtigung'
    """)

db.commit()
db.close()