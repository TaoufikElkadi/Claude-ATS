import asyncio
from tickets_api import TicketsAPI
from github_pr import GitHubPRManager
from git_manager import GitManager
from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage, AssistantMessage

class TicketAgent:
    def __init__(self):
        self.api = TicketsAPI()
        self.github = GitHubPRManager()
        self.git = GitManager()

    async def implement_ticket_with_claude(self, ticket: dict) -> str:
        """
        Use Claude Agent SDK to implement the ticket.
        Returns the final result message.
        """

        prompt = f"""You are an expert software engineer implementing a ticket.

🎫 TICKET: {ticket['title']}
📋 PRIORITY: {ticket['priority']}

📝 DESCRIPTION:
{ticket['description']}

🏗️ CODEBASE CONTEXT:
- Backend: FastAPI + Python at ../backend/
  - Main API: backend/main.py
  - Models: backend/models.py, backend/tickets_models.py
  - Database: SQLite (tickets.db)

- Frontend: Next.js + TypeScript at ../frontend/
  - Pages: frontend/pages/
  - Components: frontend/components/
  - API client: frontend/lib/api.ts (or similar)

- This is a todo app with a ticket system for task management

🎯 YOUR TASK:
1. Understand the requirement from the ticket description
2. Explore the relevant files to understand existing patterns
3. Implement the changes following the existing code style
4. Make sure your changes are minimal and focused
5. Verify your implementation makes sense

📏 GUIDELINES:
- Follow existing code patterns and style
- Make minimal changes - only what's needed for the ticket
- Don't add unnecessary features or refactoring
- Keep it simple and maintainable
- Use existing types, models, and utilities

When you're done, provide a summary of what you changed and why.
"""

        result = None
        tools_used = []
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
                    if hasattr(block, "name") and block.name not in tools_used:
                        tools_used.append(block.name)
                        print(f"   🔧 Using: {block.name}")
            if isinstance(message, ResultMessage):
                result = message.result
            
        print(f"\n   📊 Tools used: {', '.join(tools_used)}")
        return result


    async def process_ticket(self, ticket: dict) -> str:
        """
        Process the ticket and return the final result.
        """

        print(f"\n{'='*60}")
        print(f"🎫 PROCESSING TICKET")
        print(f"{'='*60}")
        
        try:

            print("📋 Step 1: Fetching ticket...")
            ticket = await self.api.get_ticket(ticket['ticket_id'])
            print(f"   ✅ Ticket: {ticket['title']}")
            print(f"   📝 Description: {ticket['description'][:60]}...")
            print(f"   ⚡ Priority: {ticket['priority']}\n")

            if ticket['status'] != 'open':
                print(f"   ⚠️  Ticket status is '{ticket['status']}', not 'open'")
                print("   ℹ️  Skipping this ticket\n")
                return

            print("📝 Step 2: Updating ticket status to 'in_progress'...")
            await self.api.update_ticket_status(ticket['ticket_id'], 'in_progress')
            print("   ✅ Status updated\n")

            print("🌿 Step 3: Creating feature branch...")
            branch_name = self.git.create_feature_branch(
                ticket['ticket_id'],
                ticket['title']
            )
            print(f"   ✅ Branch created: {branch_name}\n")

            print("🤖 Step 4: Implementing ticket with Claude Agent...")
            print("   (This may take a minute...)\n")
            result = await self.implement_ticket_with_claude(ticket)
            print(f"\n   ✅ Implementation complete!")
            print(f"\n   📄 Summary:\n{result}\n")

            if not self.git.has_changes():
                print("   ⚠️  No changes were made by the agent")
                print("   📝 Reverting ticket status to 'open'...")
                await self.api.update_ticket_status(ticket['ticket_id'], 'open')
                return

            print("💾 Step 5: Committing changes...")
            committed = self.git.commit_changes(
                ticket['ticket_id'],
                ticket['title'],
                ticket['description']
            )

            if not committed:
                print("   ⚠️  Nothing to commit")
                return

            print("⬆️ Step 6: Pushing branch and creating PR...")
            push_success = self.git.push_branch(branch_name)
            if not push_success:
                print("   ❌ Failed to push branch")
                return

            print("📤 Step 7: Creating pull request...")
            pr_url = self.github.create_pr(
                branch_name,
                ticket['ticket_id'],
                ticket['title'],
                ticket['description'],
                ticket['priority']
            )
            print(f"   ✅ PR created: {pr_url}\n")

            print("✅ Step 8: Updating ticket status to 'completed'...")
            await self.api.update_ticket_status(ticket['ticket_id'], 'completed')
            print("   ✅ Status updated\n")

            if pr_url:
                print(f"📎 Pull Request: {pr_url}")
            print(f"{'='*70}\n")

        except Exception as e:
            print(f"\n❌ ERROR: {e}")
            print("📝 Reverting ticket status to 'open'...")
            try:
                await self.api.update_ticket_status(ticket['ticket_id'], 'open')
            except:
                pass
            raise

    async def process_all_open_tickets(self):
        """Process all open tickets (one at a time)"""
        while True:
            print("📋 Fetching open tickets...")
            tickets = await self.api.get_open_tickets()
            if not tickets:
                print("❌ No open tickets found. Sleeping for 20 seconds...")
                await asyncio.sleep(20)
                continue

            ticket = self.api.select_next_ticket(tickets)
            print(f"✅ Selected ticket: {ticket['title']}\n")

            await self.process_ticket(ticket)

            await asyncio.sleep(10)

async def main():
    import sys
    agent = TicketAgent()
    if len(sys.argv) > 1:
        ticket_id = sys.argv[1]
        ticket = await agent.api.get_ticket(ticket_id)
        await agent.process_ticket(ticket)
    else:
        await agent.process_all_open_tickets()

if __name__ == "__main__":
    asyncio.run(main())