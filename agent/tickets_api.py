from re import T
import httpx
import os
from typing import List, Optional
from datetime import datetime



class TicketsAPI:
    def __init__(self,base_url:str=None):
        self.base_url = base_url or os.environ.get(
            "TICKETS_API_URL",
            "http://localhost:8000"
        )

    async def get_all_tickets(self) -> List[dict]:
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{self.base_url}/tickets")
            response.raise_for_status()
            return response.json()

    async def get_open_tickets(self) -> List[dict]:
        all_tickets = await self.get_all_tickets()
        return [ticket for ticket in all_tickets if ticket["status"] == "open"]

    async def get_ticket(self, ticket_id: str) -> dict:
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{self.base_url}/tickets/{ticket_id}")
            response.raise_for_status()
            return response.json()
        
    async def create_ticket(self, ticket: dict) -> dict:
        async with httpx.AsyncClient() as client:
            response = await client.post(f"{self.base_url}/tickets", json=ticket)
            response.raise_for_status()
            return response.json()

    async def update_ticket_status(self, ticket_id: str, status: str) -> dict:
        async with httpx.AsyncClient() as client:
            response = await client.patch(f"{self.base_url}/tickets/{ticket_id}", json={"status": status})
            response.raise_for_status()
            return response.json()

    def select_next_ticket(self, tickets: List[dict]) -> Optional[dict]:
        if not tickets:
            return None
        priority_order = {"high": 0, "medium": 1, "low": 2}
        sorted_tickets = sorted(tickets, key=lambda t: (priority_order.get(t["priority"], 999), datetime.fromisoformat(t["created_at"].replace("Z", "+00:00"))))
        return sorted_tickets[0]

if __name__ == "__main__":
    import asyncio
    api = TicketsAPI()
    async def test():
        print("📋 Fetching open tickets...")
        tickets = await api.get_open_tickets()
        print(f"Found {len(tickets)} open tickets")
        if tickets:
            next_ticket = api.select_next_ticket(tickets)
            print(f"Next ticket to work on: {next_ticket['title']}")
            print(f"ID: {next_ticket['ticket_id'][:8]}...")
            print(f"Priority: {next_ticket['priority']}")
            print(f"Description: {next_ticket['description'][:60]}...")
    asyncio.run(test())