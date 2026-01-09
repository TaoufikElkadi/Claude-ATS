from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class TodoBase(BaseModel):
    text: str


class TodoCreate(TodoBase):
    pass


class TodoUpdate(BaseModel):
    text: Optional[str] = None
    completed: Optional[bool] = None


class Todo(TodoBase):
    id: str
    completed: bool
    createdAt: str

    class Config:
        from_attributes = True
