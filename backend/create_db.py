import sqlite3
from tickets_models import TicketCreate


con = sqlite3.connect('tickets.db')
cur = con.cursor()

def init_db():
    cur.execute('''
        CREATE TABLE IF NOT EXISTS tickets (
            ticket_id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            status TEXT NOT NULL,
            created_at TEXT NOT NULL,
            completed_at TEXT,
            priority TEXT NOT NULL
        )
    ''')

init_db()
con.commit()
con.close()
