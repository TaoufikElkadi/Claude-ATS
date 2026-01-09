from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from datetime import datetime
from typing import List
from contextlib import contextmanager
import sqlite3
import uuid

from models import Todo, TodoCreate, TodoUpdate
from tickets_models import Ticket, TicketCreate, TicketUpdate, TicketStatus, PriorityLevel

app = FastAPI(title="Todo API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3001", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# In-memory storage
todos_db: dict[str, Todo] = {}

# Database helper
@contextmanager
def get_db():
    conn = sqlite3.connect("tickets.db")
    try:
        yield conn
    finally:
        conn.close()


@app.get("/")
async def root():
    return {"message": "Todo API is running"}


@app.get("/todos", response_model=List[Todo])
async def get_todos():
    return list(todos_db.values())

@app.get("/tickets", response_model=List[Ticket])
async def get_tickets():
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM tickets")
        rows = cursor.fetchall()
        return [
            Ticket(
                ticket_id=row[0],
                title=row[1],
                description=row[2],
                status=TicketStatus(row[3]),
                created_at=datetime.fromisoformat(row[4]),
                completed_at=datetime.fromisoformat(row[5]) if row[5] else None,
                priority=PriorityLevel(row[6])
            )
            for row in rows
        ]


@app.post("/todos", response_model=Todo, status_code=201)
async def create_todo(todo: TodoCreate):
    todo_id = str(uuid.uuid4())
    new_todo = Todo(
        id=todo_id,
        text=todo.text,
        completed=False,
        createdAt=datetime.now().isoformat()
    )
    todos_db[todo_id] = new_todo
    return new_todo

@app.post("/tickets", response_model=Ticket, status_code=201)
async def create_ticket(ticket: TicketCreate):
    ticket_id = str(uuid.uuid4())
    created_at = datetime.now()

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO tickets (ticket_id, title, description, status, created_at, completed_at, priority) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (ticket_id, ticket.title, ticket.description, TicketStatus.open.value, created_at.isoformat(), None, ticket.priority.value)
        )
        conn.commit()

    new_ticket = Ticket(
        ticket_id=ticket_id,
        title=ticket.title,
        description=ticket.description,
        status=TicketStatus.open,
        created_at=created_at,
        completed_at=None,
        priority=ticket.priority
    )
    return new_ticket

@app.get("/todos/{todo_id}", response_model=Todo)
async def get_todo(todo_id: str):
    if todo_id not in todos_db:
        raise HTTPException(status_code=404, detail="Todo not found")
    return todos_db[todo_id]

@app.get("/tickets/{ticket_id}", response_model=Ticket)
async def get_ticket(ticket_id: str):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM tickets WHERE ticket_id = ?", (ticket_id,))
        ticket = cursor.fetchone()
        if ticket is None:
            raise HTTPException(status_code=404, detail="Ticket not found")
        return Ticket(
            ticket_id=ticket[0],
            title=ticket[1],
            description=ticket[2],
            status=TicketStatus(ticket[3]),
            created_at=datetime.fromisoformat(ticket[4]),
            completed_at=datetime.fromisoformat(ticket[5]) if ticket[5] else None,
            priority=PriorityLevel(ticket[6])
        )


@app.patch("/todos/{todo_id}", response_model=Todo)
async def update_todo(todo_id: str, todo_update: TodoUpdate):
    if todo_id not in todos_db:
        raise HTTPException(status_code=404, detail="Todo not found")

    todo = todos_db[todo_id]

    if todo_update.text is not None:
        todo.text = todo_update.text
    if todo_update.completed is not None:
        todo.completed = todo_update.completed

    todos_db[todo_id] = todo
    return todo

@app.patch("/tickets/{ticket_id}", response_model=Ticket)
async def update_ticket(ticket_id: str, ticket_update: TicketUpdate):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM tickets WHERE ticket_id = ?", (ticket_id,))
        row = cursor.fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Ticket not found")

        # Build updated ticket with existing values
        updated_title = ticket_update.title if ticket_update.title is not None else row[1]
        updated_description = ticket_update.description if ticket_update.description is not None else row[2]
        updated_status = ticket_update.status.value if ticket_update.status is not None else row[3]
        updated_priority = ticket_update.priority.value if ticket_update.priority is not None else row[6]

        # If status is being changed to 'completed', set completed_at
        completed_at = row[5]
        if ticket_update.status == TicketStatus.completed and row[3] != TicketStatus.completed.value:
            completed_at = datetime.now().isoformat()

        # Update the database
        cursor.execute(
            "UPDATE tickets SET title = ?, description = ?, status = ?, priority = ?, completed_at = ? WHERE ticket_id = ?",
            (updated_title, updated_description, updated_status, updated_priority, completed_at, ticket_id)
        )
        conn.commit()

        # Return the updated ticket
        return Ticket(
            ticket_id=row[0],
            title=updated_title,
            description=updated_description,
            status=TicketStatus(updated_status),
            created_at=datetime.fromisoformat(row[4]),
            completed_at=datetime.fromisoformat(completed_at) if completed_at else None,
            priority=PriorityLevel(updated_priority)
        )

@app.delete("/tickets/{ticket_id}", status_code=204)
async def delete_ticket(ticket_id: str):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT ticket_id FROM tickets WHERE ticket_id = ?", (ticket_id,))
        if cursor.fetchone() is None:
            raise HTTPException(status_code=404, detail="Ticket not found")

        cursor.execute("DELETE FROM tickets WHERE ticket_id = ?", (ticket_id,))
        conn.commit()
    return None

@app.delete("/todos/{todo_id}", status_code=204)
async def delete_todo(todo_id: str):
    if todo_id not in todos_db:
        raise HTTPException(status_code=404, detail="Todo not found")

    del todos_db[todo_id]
    return None
