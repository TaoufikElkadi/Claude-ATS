from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from enum import Enum


class PriorityLevel(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"


class TicketStatus(str, Enum):
    open = "open"
    in_progress = "in_progress"
    completed = "completed"
    closed = "closed"


class TicketBase(BaseModel):
    title: str
    description: str
    priority: PriorityLevel

class TicketCreate(TicketBase):
    pass

class TicketUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[TicketStatus] = None
    priority: Optional[PriorityLevel] = None

class Ticket(TicketBase):
    ticket_id: str
    status: TicketStatus
    created_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True