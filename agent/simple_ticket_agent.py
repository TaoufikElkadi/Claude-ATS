import asyncio
from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage, AssistantMessage
from tickets_api import TicketsAPI
from github_pr import GitHubPRManager
from git_manager import GitManager

async def implement_ticket(ticket: dict):
    """
    Use Claude Agent SDK to implement a ticket.
    Claude will read files, make changes, and report back.
    """

    print(f"\n{'='*60}")
    print(f"🎫 IMPLEMENTING TICKET")
    print(f"{'='*60}")
    print(f"Title: {ticket['title']}")

    prompt = f"""You are an expert software engineer implementing a ticket.

TICKET: {ticket['title']}

DESCRIPTION:
{ticket['description']}

PRIORITY: {ticket['priority']}

CODEBASE CONTEXT:
- Backend: FastAPI + Python at ../backend/
- Frontend: Next.js + TypeScript at ../frontend/
- This is a todo application with a ticket system

YOUR TASK:
1. Understand what needs to be implemented from the description
2. Find and read the relevant files
3. Make the necessary changes
4. Verify your changes make sense

When you're done, explain what you changed and why.
"""

    result = None
    async for message in query(
        prompt=prompt,
        options=ClaudeAgentOptions(
            allowed_tools=[
                "Read",
                "Edit",
                "Write",
                "Bash",
                "Glob",
                "Grep",
                "WebSearch",
                "WebFetch",
            ],
            permission_mode="acceptEdits",
            system_prompt="You are an expert software engineer implementing a ticket. You are working in a codebase with a ticket system. You are using the Claude Agent SDK to implement the ticket.",
        )
    ):
        if isinstance(message, AssistantMessage):
            for block in message.content:
                if hasattr(block, "text"):
                    print(f"💭 {block.text[:80]}...")
                elif hasattr(block, "name"):
                    print(f"🔧 Using tool: {block.name}")
                    if hasattr(block, "input"):
                        print(f"      Input: {block.input}")

        if isinstance(message, ResultMessage):
            result = message.result
            
    print(f"\n{'='*60}")
    print("✅ IMPLEMENTATION COMPLETE")
    print(f"{'='*60}")
    print(result)
    print(f"{'='*60}\n")

    return result



async def main():

    api = TicketsAPI()

    while True:
        print("📋 Fetching open tickets...")
        tickets = await api.get_open_tickets()
        if not tickets:
            print("❌ No open tickets found. Sleeping for 10 seconds...")
            await asyncio.sleep(60)
            continue

        ticket =  api.select_next_ticket(tickets)
        print(f"✅ Selected ticket: {ticket['title']}\n")

        print("📝 Updating ticket status to 'in_progress'...")
        await api.update_ticket_status(ticket['ticket_id'], 'in_progress')

        try:
            result = await implement_ticket(ticket)

            print("\n📝 Updating ticket status to 'completed'...")
            await api.update_ticket_status(ticket['ticket_id'], 'completed')

            print("\n🎉 SUCCESS! Ticket implemented and marked complete.")
        except Exception as e:
            print(f"\n❌ ERROR: {e}")
            print("📝 Reverting ticket status to 'open'...")

        await asyncio.sleep(10)
    


if __name__ == "__main__":
    asyncio.run(main())