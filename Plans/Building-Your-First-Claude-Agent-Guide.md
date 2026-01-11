# Building Your First Claude Agent: A Step-by-Step Learning Guide
## Using the Claude Agent SDK

## 🎯 What You'll Build

By the end of this guide, you'll have built an **autonomous coding agent** that:
- Monitors your ticket system for open tasks
- Understands requirements from ticket descriptions
- Implements code changes automatically (reads, edits, runs tests)
- Creates pull requests with your changes
- Updates ticket status throughout the process

**All using the Claude Agent SDK** - no need to implement tool execution or agent loops yourself!

---

## 📚 What You'll Learn

### Core Concepts
1. **Agentic Systems vs Traditional Automation** - What makes software truly "agentic"
2. **Claude Agent SDK** - How it differs from the raw API and why it's powerful
3. **Built-in Tools** - Read, Edit, Bash, Glob, Grep and how Claude uses them
4. **Permission Modes** - Controlling what your agent can do
5. **Sessions** - Multi-turn conversations with persistent context
6. **Hooks** - Customizing agent behavior at key lifecycle points
7. **Git Automation** - Programmatic version control workflows
8. **System Integration** - Connecting AI agents to your existing systems

### Skills You'll Develop
- Designing effective agent prompts
- Choosing the right tools for your agent
- Building reliable autonomous workflows
- Error handling and safety in agent systems
- Git workflows automation
- REST API integration with agents

---

## 🏗️ Your Current Setup

### ✅ Completed
- [x] FastAPI backend with ticket system (`backend/main.py`)
- [x] Ticket models with status tracking (`tickets_models.py`)
- [x] SQLite database for persistence (`tickets.db`)
- [x] API endpoints for ticket CRUD operations
- [x] GitHub repository initialized
- [x] GitHub CLI (`gh`) configured
- [x] API keys configured in `.env`

### 📋 Your API Endpoints
```
GET    /tickets          → Fetch all tickets
POST   /tickets          → Create new ticket
GET    /tickets/{id}     → Get specific ticket
PATCH  /tickets/{id}     → Update ticket (status, priority, etc.)
DELETE /tickets/{id}     → Delete ticket
```

### 🎫 Your Ticket Schema
```python
Ticket {
    ticket_id: str        # UUID
    title: str            # Short description
    description: str      # Detailed requirements
    status: enum          # open | in_progress | completed | closed
    priority: enum        # low | medium | high
    created_at: datetime
    completed_at: datetime | None
}
```

---

## 🚀 Phase 1: Understanding Agentic Systems (Theory)

### What is an "Agent"?

**Traditional Automation:**
```
Input → Fixed Logic → Output
```
Example: "When ticket created → send email notification"
- Deterministic
- No decision making
- Can't adapt to unexpected situations

**Agentic System:**
```
Goal → Agent (with tools) → Agent reasons → Agent acts → Checks result → Repeat until goal met
```
Example: "Implement this ticket" → Agent explores code → Agent decides approach → Agent modifies files → Agent tests changes → Agent creates PR
- Non-deterministic (within constraints)
- Makes decisions based on context
- Adapts to unexpected situations
- Uses tools to interact with environment

---

### The Claude Agent SDK vs Raw API

**Raw Anthropic API (old way):**
```python
# You implement EVERYTHING:
while not done:
    response = client.messages.create(...)
    if response.stop_reason == "tool_use":
        result = YOUR_execute_tool(tool_name, tool_input)  # You write this
        messages.append(result)
    else:
        done = True
```

**Claude Agent SDK (new way):**
```python
# SDK handles the loop and tool execution!
async for message in query(
    prompt="Fix the bug in auth.py",
    options=ClaudeAgentOptions(allowed_tools=["Read", "Edit"])
):
    print(message)  # Claude reads, finds bug, fixes it - all automatic!
```

**What the SDK gives you:**
1. ✅ **Built-in tools** - Read, Write, Edit, Bash, Glob, Grep, WebSearch, WebFetch
2. ✅ **Automatic agent loop** - No need to implement tool execution
3. ✅ **Context management** - Sessions, memory, conversation history
4. ✅ **Permission system** - Control what tools agent can use
5. ✅ **Hooks** - Customize behavior at key points
6. ✅ **Subagents** - Delegate tasks to specialized agents

---

### Built-in Tools Overview

The SDK comes with powerful tools that Claude can use automatically:

| Tool | What it does | Example use |
|------|--------------|-------------|
| **Read** | Read any file | Understanding existing code |
| **Write** | Create new files | Adding new modules |
| **Edit** | Make precise edits | Fixing bugs, adding features |
| **Bash** | Run terminal commands | Running tests, git operations |
| **Glob** | Find files by pattern | `**/*.py`, `src/**/*.ts` |
| **Grep** | Search file contents | Finding function definitions |
| **WebSearch** | Search the web | Finding documentation |
| **WebFetch** | Fetch web pages | Reading API docs |
| **AskUserQuestion** | Ask clarifying questions | Multi-choice prompts |

**You don't implement these!** The SDK executes them automatically when Claude decides to use them.

---

## 🛠️ Phase 2: Setting Up the Claude Agent SDK

### Understanding `query()` vs `ClaudeSDKClient`

The Python SDK provides **two ways** to interact with Claude:

| Feature | `query()` | `ClaudeSDKClient` |
|---------|-----------|-------------------|
| **Session** | New session each call | Maintains same session |
| **Conversation** | Single exchange | Multiple exchanges with context |
| **Use Case** | One-off tasks, automation | Interactive conversations, chatbots |
| **Hooks** | ❌ Not supported | ✅ Supported |
| **Custom Tools** | ❌ Not supported | ✅ Supported (via MCP) |
| **Interrupts** | ❌ Not supported | ✅ Supported |

**For this guide**, we'll primarily use `query()` for our ticket agent since each ticket is an independent task. We'll show `ClaudeSDKClient` examples in Phase 6 for advanced use cases.

---

### Step 2.1: Install Claude Code

The Agent SDK uses Claude Code as its runtime. Install it:

```bash
# Using the install script (recommended)
curl -fsSL https://claude.ai/install.sh | bash

# OR using Homebrew
brew install --cask claude-code

# OR using npm
npm install -g @anthropic-ai/claude-code
```

**Verify installation:**
```bash
claude --version
```

**Authenticate Claude Code:**
```bash
claude
# Follow the prompts to authenticate with your Anthropic account
```

The SDK will use this authentication automatically!

**⚠️ Alternative:** If you prefer API keys, set `ANTHROPIC_API_KEY` in your `.env` file.

```bash
# In your .env file
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

---

### Step 2.2: Create Agent Directory Structure

```bash
cd todo-app
mkdir -p agent
cd agent
```

**Install the Python SDK:**
```bash
# Activate your virtual environment
source ../venv/bin/activate

# Install the SDK
pip install claude-agent-sdk
```

**Update your requirements:**
```bash
echo "claude-agent-sdk>=0.1.0" >> requirements.txt
echo "httpx>=0.24.0" >> requirements.txt
```

---

### Step 2.3: Your First Agent - "Hello World"

**File to create:** `agent/hello_agent.py`

```python
"""
Hello World Agent - Your first interaction with Claude Agent SDK
This demonstrates the simplest possible agent.
"""

import asyncio
from claude_agent_sdk import query, ClaudeAgentOptions

async def main():
    """
    The query() function is the main entry point for the SDK.
    It returns an async iterator that streams messages as Claude works.
    """

    print("Starting agent...\n")

    async for message in query(
        prompt="List all Python files in this directory",
        options=ClaudeAgentOptions(
            allowed_tools=["Bash", "Glob"]  # Only allow these tools
        )
    ):
        # Print messages as they stream
        if hasattr(message, 'result'):
            print(f"\n✅ Result: {message.result}")

if __name__ == "__main__":
    asyncio.run(main())
```

**Run it:**
```bash
python hello_agent.py
```

**Expected output:**
```
Starting agent...

✅ Result: Found 3 Python files:
- hello_agent.py
- (other .py files in your directory)
```

**🎉 Checkpoint:** You've successfully created your first agent!

---

### Step 2.4: Understanding the Code

Let's break down what happened:

```python
async for message in query(
    prompt="List all Python files in this directory",
    options=ClaudeAgentOptions(allowed_tools=["Bash", "Glob"])
):
```

**What happened under the hood:**
1. Claude read your prompt: "List all Python files"
2. Claude decided: "I should use the Glob tool to find *.py files"
3. SDK executed: `Glob(pattern="*.py")`
4. Claude got results and formatted them for you
5. Loop ended when Claude finished the task

**You didn't write ANY of this logic!** The SDK handled:
- Tool selection
- Tool execution
- Result formatting
- Loop management

---

### Step 2.5: Exercise - Explore Your Codebase

**Challenge:** Create an agent that reads and summarizes your backend code.

```python
import asyncio
from claude_agent_sdk import query, ClaudeAgentOptions

async def main():
    async for message in query(
        prompt="Read backend/main.py and tell me what API endpoints exist",
        options=ClaudeAgentOptions(
            allowed_tools=["Read", "Glob"]  # Read files, find files
        )
    ):
        if hasattr(message, 'result'):
            print(message.result)

asyncio.run(main())
```

**Try these prompts:**
- "What models are defined in backend/tickets_models.py?"
- "Find all files in the backend directory"
- "Read the tickets API endpoints and explain what they do"

---

## 🎓 Phase 3: Understanding Messages and Streaming

### Message Types

When you iterate over `query()`, you receive different message types:

```python
async for message in query(prompt="...", options=...):
    if message.type == "assistant":
        # Claude's thinking and tool calls
        for block in message.message.content:
            if hasattr(block, "text"):
                print(block.text)  # Claude's reasoning
            elif hasattr(block, "name"):
                print(f"Using tool: {block.name}")  # Tool being called

    elif message.type == "result":
        # Final result when task completes
        print(f"Done! Status: {message.subtype}")
        print(f"Result: {message.result}")

    elif message.type == "system":
        # System events (initialization, errors, etc.)
        if message.subtype == "init":
            print(f"Session started: {message.session_id}")
```

---

### Step 3.1: Create a Detailed Agent with Full Logging

**File:** `agent/detailed_agent.py`

```python
"""
Detailed Agent - Shows all messages and agent activity
This helps you understand what's happening under the hood.
"""

import asyncio
from claude_agent_sdk import query, ClaudeAgentOptions, AssistantMessage, ResultMessage, SystemMessage

async def main():
    print("=" * 60)
    print("DETAILED AGENT - Full Message Logging")
    print("=" * 60)

    async for message in query(
        prompt="Review backend/tickets_models.py and explain the ticket status flow",
        options=ClaudeAgentOptions(
            allowed_tools=["Read", "Glob"],
            permission_mode="bypassPermissions"  # No prompts for read-only operations
        )
    ):
        # Handle different message types
        if isinstance(message, SystemMessage):
            if message.subtype == "init":
                print(f"\n🚀 Session started: {message.session_id}")

        elif isinstance(message, AssistantMessage):
            print(f"\n🤖 Claude is working...")
            for block in message.content:
                if hasattr(block, "text"):
                    print(f"   💭 Thinking: {block.text[:100]}...")
                elif hasattr(block, "name"):
                    print(f"   🔧 Using tool: {block.name}")
                    if hasattr(block, "input"):
                        print(f"      Input: {block.input}")

        elif isinstance(message, ResultMessage):
            print(f"\n✅ Task completed!")
            print(f"   Status: {message.subtype}")
            print(f"\n📋 Final Answer:")
            print("=" * 60)
            print(message.result)
            print("=" * 60)

asyncio.run(main())
```

**Run it:**
```bash
python detailed_agent.py
```

**What you'll see:**
```
============================================================
DETAILED AGENT - Full Message Logging
============================================================

🚀 Session started: abc123...

🤖 Claude is working...
   🔧 Using tool: Read
      Input: {'file_path': 'backend/tickets_models.py'}

🤖 Claude is working...
   💭 Thinking: Based on the code, I can see the ticket status flow...

✅ Task completed!
   Status: success

📋 Final Answer:
============================================================
The ticket status flow in your system is:

1. **open** - Initial state when ticket is created
2. **in_progress** - Agent or developer is working on it
3. **completed** - Implementation finished, PR created
4. **closed** - Ticket fully resolved

The status is defined as a TicketStatus enum with these four values.
============================================================
```

**Key learning:** You can see exactly what tools Claude uses and when!

---

## 🎫 Phase 4: Building the Ticket Processing Agent

Now let's build the actual ticket agent! We'll build it incrementally.

### Step 4.1: Create Tickets API Client


First, create a simple interface to your tickets API.

**File:** `agent/tickets_api.py`

```python
"""
Tickets API Client - Interface to your ticket system
"""

import httpx
import os
from typing import List, Optional
from datetime import datetime


class TicketsAPI:
    """Client for interacting with the tickets REST API"""

    def __init__(self, base_url: str = None):
        self.base_url = base_url or os.environ.get(
            "TICKETS_API_URL",
            "http://localhost:8000"
        )

    async def get_all_tickets(self) -> List[dict]:
        """Fetch all tickets"""
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{self.base_url}/tickets")
            response.raise_for_status()
            return response.json()

    async def get_open_tickets(self) -> List[dict]:
        """Fetch only open tickets"""
        all_tickets = await self.get_all_tickets()
        return [t for t in all_tickets if t["status"] == "open"]

    async def get_ticket(self, ticket_id: str) -> dict:
        """Fetch a specific ticket"""
        async with httpx.AsyncClient() as client:
            response = await client.get(f"{self.base_url}/tickets/{ticket_id}")
            response.raise_for_status()
            return response.json()

    async def update_ticket_status(
        self,
        ticket_id: str,
        status: str
    ) -> dict:
        """Update a ticket's status"""
        async with httpx.AsyncClient() as client:
            response = await client.patch(
                f"{self.base_url}/tickets/{ticket_id}",
                json={"status": status}
            )
            response.raise_for_status()
            return response.json()

    def select_next_ticket(self, tickets: List[dict]) -> Optional[dict]:
        """
        Select the next ticket to work on.
        Priority: high > medium > low
        Within same priority: oldest first (FIFO)
        """
        if not tickets:
            return None

        priority_order = {"high": 0, "medium": 1, "low": 2}

        sorted_tickets = sorted(
            tickets,
            key=lambda t: (
                priority_order.get(t["priority"], 999),
                datetime.fromisoformat(t["created_at"].replace("Z", "+00:00"))
            )
        )

        return sorted_tickets[0]


# Test the API client
if __name__ == "__main__":
    import asyncio

    async def test():
        api = TicketsAPI()

        print("📋 Fetching open tickets...")
        tickets = await api.get_open_tickets()
        print(f"   Found {len(tickets)} open tickets\n")

        if tickets:
            next_ticket = api.select_next_ticket(tickets)
            print("🎯 Next ticket to work on:")
            print(f"   ID: {next_ticket['ticket_id'][:8]}...")
            print(f"   Title: {next_ticket['title']}")
            print(f"   Priority: {next_ticket['priority']}")
            print(f"   Description: {next_ticket['description'][:60]}...")

    asyncio.run(test())
```

**Test it:**
```bash
# Make sure backend is running first!
cd ../backend
python run.py &

# Test the API client
cd ../agent
python tickets_api.py
```

---

### Step 4.2: Create a Test Ticket

Before building the full agent, create a simple test ticket:

```bash
curl -X POST http://localhost:8000/tickets \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Add comment to README",
    "description": "Add a comment at the top of README.md that says: <!-- This is a ticket agent test project -->",
    "priority": "low"
  }'
```

**Why start simple?**
- Easy to verify if agent worked
- Low risk if something goes wrong
- Fast iteration for debugging

---

### Step 4.3: Build a Simple Ticket Implementation Agent

Let's build an agent that can implement a single ticket (without git yet).

**File:** `agent/simple_ticket_agent.py`

```python
"""
Simple Ticket Agent - Implements a single ticket
This version doesn't handle git - it just makes the code changes.
"""

import asyncio
from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage
from tickets_api import TicketsAPI


async def implement_ticket(ticket: dict):
    """
    Use Claude Agent SDK to implement a ticket.
    Claude will read files, make changes, and report back.
    """

    print(f"\n{'='*60}")
    print(f"🎫 IMPLEMENTING TICKET")
    print(f"{'='*60}")
    print(f"Title: {ticket['title']}")
    print(f"Priority: {ticket['priority']}")
    print(f"Description:\n{ticket['description']}")
    print(f"{'='*60}\n")

    # Build the prompt for Claude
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

    # Run the agent with appropriate tools
    result = None
    async for message in query(
        prompt=prompt,
        options=ClaudeAgentOptions(
            allowed_tools=[
                "Read",      # Read existing files
                "Write",     # Create new files
                "Edit",      # Modify existing files
                "Glob",      # Find files
                "Grep",      # Search code
            ],
            permission_mode="acceptEdits",  # Auto-approve file edits
            system_prompt="You are an expert full-stack developer. Write clean, maintainable code that follows existing patterns in the codebase."
        )
    ):
        # Print progress
        if hasattr(message, "message") and hasattr(message.message, "content"):
            for block in message.message.content:
                if hasattr(block, "text"):
                    print(f"💭 {block.text[:80]}...")
                elif hasattr(block, "name"):
                    print(f"🔧 Using: {block.name}")

        # Capture the final result
        if isinstance(message, ResultMessage):
            result = message.result

    print(f"\n{'='*60}")
    print("✅ IMPLEMENTATION COMPLETE")
    print(f"{'='*60}")
    print(result)
    print(f"{'='*60}\n")

    return result


async def main():
    """Main function - process one ticket"""

    api = TicketsAPI()

    # Get open tickets
    print("📋 Fetching open tickets...")
    tickets = await api.get_open_tickets()

    if not tickets:
        print("❌ No open tickets found!")
        return

    # Select the next ticket
    ticket = api.select_next_ticket(tickets)
    print(f"✅ Selected ticket: {ticket['title']}\n")

    # Update status to in_progress
    print("📝 Updating ticket status to 'in_progress'...")
    await api.update_ticket_status(ticket['ticket_id'], 'in_progress')

    try:
        # Implement the ticket using Claude
        result = await implement_ticket(ticket)

        # Update status to completed
        print("\n📝 Updating ticket status to 'completed'...")
        await api.update_ticket_status(ticket['ticket_id'], 'completed')

        print("\n🎉 SUCCESS! Ticket implemented and marked complete.")

    except Exception as e:
        print(f"\n❌ ERROR: {e}")
        print("📝 Reverting ticket status to 'open'...")
        await api.update_ticket_status(ticket['ticket_id'], 'open')
        raise


if __name__ == "__main__":
    asyncio.run(main())
```

**Test it:**
```bash
python simple_ticket_agent.py
```

**What will happen:**
1. Agent fetches your test ticket ("Add comment to README")
2. Updates ticket to "in_progress"
3. Claude reads README.md
4. Claude edits README.md to add the comment
5. Updates ticket to "completed"

**Check the result:**
```bash
head -n 3 ../README.md
# Should show the comment added at the top!
```

**🎉 Checkpoint:** Your agent can now implement simple tickets!

---

### Step 4.4: Understanding Permission Modes

The SDK has different permission modes:

| Mode | Behavior | When to use |
|------|----------|-------------|
| `acceptEdits` | Auto-approves Read/Write/Edit, asks for Bash | Safe file operations |
| `bypassPermissions` | Auto-approves everything | CI/CD, trusted automation |
| `default` | Requires `can_use_tool` callback | Custom approval logic |

**Example with custom approval:**

```python
async def can_use_tool(tool_name: str, tool_input: dict) -> bool:
    """Custom approval function"""
    if tool_name == "Bash":
        command = tool_input.get("command", "")
        # Only allow safe commands
        if command.startswith("git") or command.startswith("pytest"):
            return True
        else:
            print(f"⚠️  Blocked dangerous command: {command}")
            return False
    return True  # Allow other tools

async for message in query(
    prompt="...",
    options=ClaudeAgentOptions(
        allowed_tools=["Read", "Edit", "Bash"],
        can_use_tool=can_use_tool  # Custom approval
    )
):
    ...
```

---

## 🔄 Phase 5: Adding Git Integration

Now let's add git operations to create branches and commits.

### Step 5.1: Create Git Workflow Manager

**File:** `agent/git_manager.py`

```python
"""
Git Workflow Manager - Handles all git operations
Uses subprocess to run git commands.
"""

import subprocess
from pathlib import Path
from typing import Tuple


class GitManager:
    """Manages git operations for the agent"""

    def __init__(self, repo_path: str = ".."):
        self.repo_path = Path(repo_path).resolve()

    def run_git_command(self, *args) -> Tuple[int, str, str]:
        """
        Run a git command and return (returncode, stdout, stderr)
        """
        result = subprocess.run(
            ["git", "-C", str(self.repo_path)] + list(args),
            capture_output=True,
            text=True
        )
        return result.returncode, result.stdout.strip(), result.stderr.strip()

    def get_current_branch(self) -> str:
        """Get the name of the current branch"""
        returncode, stdout, stderr = self.run_git_command("branch", "--show-current")
        if returncode != 0:
            raise Exception(f"Failed to get current branch: {stderr}")
        return stdout

    def create_feature_branch(self, ticket_id: str, ticket_title: str) -> str:
        """
        Create a new feature branch for the ticket.
        Format: feature/short-title-shortid
        """
        # Clean the title for branch name
        clean_title = "".join(
            c if c.isalnum() or c == " " else ""
            for c in ticket_title.lower()
        )
        clean_title = "-".join(clean_title.split())[:40]

        # Short ticket ID
        short_id = ticket_id[:8]
        branch_name = f"feature/{clean_title}-{short_id}"

        # Checkout main and pull latest
        print("   📍 Checking out main branch...")
        self.run_git_command("checkout", "main")

        print("   ⬇️  Pulling latest changes...")
        self.run_git_command("pull", "origin", "main")

        # Create and checkout new branch
        print(f"   🌿 Creating branch: {branch_name}")
        returncode, stdout, stderr = self.run_git_command("checkout", "-b", branch_name)

        if returncode != 0:
            raise Exception(f"Failed to create branch: {stderr}")

        return branch_name

    def has_changes(self) -> bool:
        """Check if there are uncommitted changes"""
        returncode, stdout, _ = self.run_git_command("status", "--porcelain")
        return bool(stdout)

    def commit_changes(self, ticket_id: str, title: str, description: str) -> bool:
        """
        Stage all changes and create a commit.
        Returns True if there were changes to commit.
        """
        if not self.has_changes():
            print("   ℹ️  No changes to commit")
            return False

        # Stage all changes
        print("   ➕ Staging changes...")
        self.run_git_command("add", ".")

        # Create commit message
        commit_message = f"""[Ticket #{ticket_id[:8]}] {title}

{description}

Ticket-ID: {ticket_id}

Co-Authored-By: Claude Agent <agent@anthropic.com>
"""

        # Commit
        print("   💾 Creating commit...")
        returncode, stdout, stderr = self.run_git_command(
            "commit",
            "-m",
            commit_message
        )

        if returncode != 0:
            raise Exception(f"Failed to commit: {stderr}")

        print(f"   ✅ Commit created")
        return True

    def push_branch(self, branch_name: str) -> bool:
        """Push the branch to origin"""
        print(f"   ⬆️  Pushing branch {branch_name}...")
        returncode, stdout, stderr = self.run_git_command(
            "push",
            "-u",
            "origin",
            branch_name
        )

        if returncode != 0:
            print(f"   ❌ Failed to push: {stderr}")
            return False

        print(f"   ✅ Branch pushed successfully")
        return True


# Test
if __name__ == "__main__":
    git = GitManager()
    print(f"Repository: {git.repo_path}")
    print(f"Current branch: {git.get_current_branch()}")
    print(f"Has changes: {git.has_changes()}")
```

---

### Step 5.2: Create GitHub PR Manager

**File:** `agent/github_pr.py`

```python
"""
GitHub PR Manager - Creates pull requests using gh CLI
"""

import subprocess
import os
from typing import Optional


class GitHubPRManager:
    """Creates GitHub pull requests via gh CLI"""

    def __init__(self, repo_path: str = ".."):
        self.repo_path = repo_path

    def create_pr(
        self,
        branch_name: str,
        ticket_id: str,
        title: str,
        description: str,
        priority: str
    ) -> Optional[str]:
        """
        Create a pull request using gh CLI.
        Returns the PR URL if successful.
        """

        pr_body = f"""## 🎫 Ticket Details

- **Ticket ID**: `{ticket_id}`
- **Priority**: `{priority}`

## 📝 Description

{description}

## 🤖 Implementation

This PR was automatically generated by the Claude Agent.

**Ticket ID**: {ticket_id}

---

*🤖 Generated by Claude Agent*
"""

        print(f"   📤 Creating pull request...")

        result = subprocess.run(
            [
                "gh", "pr", "create",
                "--title", f"[{priority.upper()}] {title}",
                "--body", pr_body,
                "--base", "main",
                "--head", branch_name,
                "--label", "automated",
                "--label", f"priority-{priority}"
            ],
            cwd=self.repo_path,
            capture_output=True,
            text=True
        )

        if result.returncode != 0:
            print(f"   ❌ Failed to create PR: {result.stderr}")
            return None

        # Extract PR URL from output
        pr_url = result.stdout.strip()
        print(f"   ✅ Pull request created: {pr_url}")

        return pr_url


# Test
if __name__ == "__main__":
    # This is just a test - don't actually create a PR
    pr = GitHubPRManager()
    print("GitHub PR Manager initialized")
    print(f"Repo path: {pr.repo_path}")
```

---

### Step 5.3: Build the Full Ticket Agent with Git

Now combine everything into the complete autonomous agent!

**File:** `agent/ticket_agent.py`

```python
"""
Full Ticket Agent - Complete autonomous ticket implementation system
Fetches tickets, implements them, creates PRs, updates status.
"""

import asyncio
from claude_agent_sdk import query, ClaudeAgentOptions, ResultMessage
from tickets_api import TicketsAPI
from git_manager import GitManager
from github_pr import GitHubPRManager


class TicketAgent:
    """Autonomous agent that processes tickets end-to-end"""

    def __init__(self):
        self.api = TicketsAPI()
        self.git = GitManager()
        self.github = GitHubPRManager()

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
                    "Read",     # Read files
                    "Write",    # Create files
                    "Edit",     # Modify files
                    "Glob",     # Find files
                    "Grep",     # Search code
                    "Bash",     # Run commands (for testing)
                ],
                permission_mode="acceptEdits",  # Auto-approve file edits
                system_prompt="You are an expert full-stack developer. Write clean, maintainable code."
            )
        ):
            # Track tools used
            if hasattr(message, "message") and hasattr(message.message, "content"):
                for block in message.message.content:
                    if hasattr(block, "name") and block.name not in tools_used:
                        tools_used.append(block.name)
                        print(f"   🔧 Using: {block.name}")

            # Capture result
            if isinstance(message, ResultMessage):
                result = message.result

        print(f"\n   📊 Tools used: {', '.join(tools_used)}")
        return result

    async def process_ticket(self, ticket_id: str):
        """
        Process a single ticket end-to-end:
        1. Fetch ticket
        2. Update to in_progress
        3. Create git branch
        4. Implement with Claude
        5. Commit changes
        6. Push and create PR
        7. Update to completed
        """

        print(f"\n{'='*70}")
        print(f"🎫 PROCESSING TICKET")
        print(f"{'='*70}\n")

        try:
            # 1. Fetch ticket
            print("📋 Step 1: Fetching ticket...")
            ticket = await self.api.get_ticket(ticket_id)
            print(f"   ✅ Ticket: {ticket['title']}")
            print(f"   📝 Description: {ticket['description'][:60]}...")
            print(f"   ⚡ Priority: {ticket['priority']}\n")

            if ticket['status'] != 'open':
                print(f"   ⚠️  Ticket status is '{ticket['status']}', not 'open'")
                print("   ℹ️  Skipping this ticket\n")
                return

            # 2. Update to in_progress
            print("📝 Step 2: Updating ticket status to 'in_progress'...")
            await self.api.update_ticket_status(ticket_id, 'in_progress')
            print("   ✅ Status updated\n")

            # 3. Create git branch
            print("🌿 Step 3: Creating feature branch...")
            branch_name = self.git.create_feature_branch(
                ticket['ticket_id'],
                ticket['title']
            )
            print(f"   ✅ Branch created: {branch_name}\n")

            # 4. Implement with Claude
            print("🤖 Step 4: Implementing ticket with Claude Agent...")
            print("   (This may take a minute...)\n")
            result = await self.implement_ticket_with_claude(ticket)
            print(f"\n   ✅ Implementation complete!")
            print(f"\n   📄 Summary:\n{result}\n")

            # Check if there are changes
            if not self.git.has_changes():
                print("   ⚠️  No changes were made by the agent")
                print("   📝 Reverting ticket status to 'open'...")
                await self.api.update_ticket_status(ticket_id, 'open')
                return

            # 5. Commit changes
            print("💾 Step 5: Committing changes...")
            committed = self.git.commit_changes(
                ticket['ticket_id'],
                ticket['title'],
                ticket['description']
            )

            if not committed:
                print("   ⚠️  Nothing to commit")
                return

            # 6. Push and create PR
            print("\n⬆️  Step 6: Pushing branch and creating PR...")
            push_success = self.git.push_branch(branch_name)

            if not push_success:
                print("   ❌ Failed to push branch")
                return

            pr_url = self.github.create_pr(
                branch_name,
                ticket['ticket_id'],
                ticket['title'],
                ticket['description'],
                ticket['priority']
            )

            # 7. Update to completed
            print("\n✅ Step 7: Updating ticket status to 'completed'...")
            await self.api.update_ticket_status(ticket_id, 'completed')

            print(f"\n{'='*70}")
            print("🎉 SUCCESS! Ticket processed successfully")
            print(f"{'='*70}")
            if pr_url:
                print(f"📎 Pull Request: {pr_url}")
            print(f"{'='*70}\n")

        except Exception as e:
            print(f"\n❌ ERROR: {e}")
            print("📝 Reverting ticket status to 'open'...")
            try:
                await self.api.update_ticket_status(ticket_id, 'open')
            except:
                pass
            raise

    async def process_all_open_tickets(self):
        """Process all open tickets (one at a time)"""

        print("📋 Fetching all open tickets...\n")
        tickets = await self.api.get_open_tickets()

        if not tickets:
            print("✅ No open tickets found!\n")
            return

        print(f"Found {len(tickets)} open ticket(s)\n")

        # Process each ticket
        for i, ticket in enumerate(tickets, 1):
            print(f"\n{'#'*70}")
            print(f"# Processing ticket {i}/{len(tickets)}")
            print(f"{'#'*70}\n")

            await self.process_ticket(ticket['ticket_id'])


async def main():
    """Main entry point"""

    import sys

    agent = TicketAgent()

    if len(sys.argv) > 1:
        # Process specific ticket by ID
        ticket_id = sys.argv[1]
        await agent.process_ticket(ticket_id)
    else:
        # Process all open tickets
        await agent.process_all_open_tickets()


if __name__ == "__main__":
    asyncio.run(main())
```

---

### Step 5.4: Run the Full Agent!

**Make sure your backend is running:**
```bash
cd backend
python run.py &
```

**Run the agent:**
```bash
cd agent
python ticket_agent.py
```

**Or process a specific ticket:**
```bash
python ticket_agent.py <ticket-id>
```

**What will happen:**
1. Agent fetches open tickets
2. Selects highest priority ticket
3. Updates status to "in_progress"
4. Creates feature branch
5. Claude reads relevant files
6. Claude makes code changes
7. Agent commits changes
8. Agent pushes branch
9. Agent creates pull request
10. Updates ticket to "completed"

**Check the results:**
```bash
# Check git branches
git branch

# Check git log
git log --oneline -3

# Check GitHub
gh pr list
```

**🎉 CHECKPOINT: You have a fully autonomous coding agent!**

---

## 🎓 Phase 6: Advanced Features

### Step 6.1: Error Handling

The SDK provides specific error types for different failures:

```python
"""
Proper Error Handling for Claude Agent SDK
"""

import asyncio
from claude_agent_sdk import (
    query,
    ClaudeAgentOptions,
    CLINotFoundError,
    CLIConnectionError,
    ProcessError,
    CLIJSONDecodeError,
    ClaudeSDKError
)

async def safe_agent_call(prompt: str):
    """Call agent with proper error handling"""

    try:
        async for message in query(
            prompt=prompt,
            options=ClaudeAgentOptions(
                allowed_tools=["Read", "Edit"],
                permission_mode="acceptEdits"
            )
        ):
            if hasattr(message, 'result'):
                return message.result

    except CLINotFoundError as e:
        print("❌ Claude Code not installed!")
        print("   Install: npm install -g @anthropic-ai/claude-code")
        print(f"   Or: curl -fsSL https://claude.ai/install.sh | bash")
        raise

    except CLIConnectionError as e:
        print("❌ Failed to connect to Claude Code")
        print("   Make sure Claude Code is properly installed")
        print(f"   Error: {e}")
        raise

    except ProcessError as e:
        print(f"❌ Claude Code process failed")
        print(f"   Exit code: {e.exit_code}")
        print(f"   Stderr: {e.stderr}")
        raise

    except CLIJSONDecodeError as e:
        print(f"❌ Failed to parse Claude Code response")
        print(f"   Invalid line: {e.line}")
        print(f"   Original error: {e.original_error}")
        raise

    except ClaudeSDKError as e:
        print(f"❌ Claude SDK error: {e}")
        raise

    except Exception as e:
        print(f"❌ Unexpected error: {e}")
        raise

# Test error handling
asyncio.run(safe_agent_call("Read the README.md file"))
```

**Common errors and solutions:**

| Error | Cause | Solution |
|-------|-------|----------|
| `CLINotFoundError` | Claude Code not installed | Install Claude Code |
| `CLIConnectionError` | Can't connect to Claude Code | Check installation, restart terminal |
| `ProcessError` | Claude Code crashed | Check stderr output, file bug report |
| `CLIJSONDecodeError` | Invalid response format | Usually a bug, file report |

---

### Step 6.2: Using `ClaudeSDKClient` for Continuous Conversations

For interactive applications where Claude needs to remember context across multiple exchanges, use `ClaudeSDKClient`:

```python
"""
ClaudeSDKClient - Continuous conversation example
Use this when you need Claude to remember previous context.
"""

import asyncio
from claude_agent_sdk import ClaudeSDKClient, ClaudeAgentOptions, AssistantMessage, TextBlock, ResultMessage

async def interactive_session():
    """Example: Claude remembers context across multiple questions"""

    options = ClaudeAgentOptions(
        allowed_tools=["Read", "Glob", "Grep"],
        permission_mode="bypassPermissions"
    )

    async with ClaudeSDKClient(options=options) as client:
        # First question
        print("\n📝 Question 1: Read the tickets_models.py file")
        await client.query("Read backend/tickets_models.py and understand it")

        async for message in client.receive_response():
            if isinstance(message, AssistantMessage):
                for block in message.content:
                    if isinstance(block, TextBlock):
                        print(f"   📖 {block.text[:100]}...")
            elif isinstance(message, ResultMessage):
                print(f"   ✅ Turn completed\n")

        # Follow-up question - Claude REMEMBERS the file content!
        print("📝 Question 2: What status values are available?")
        await client.query("What status values can a ticket have?")

        async for message in client.receive_response():
            if isinstance(message, AssistantMessage):
                for block in message.content:
                    if isinstance(block, TextBlock):
                        print(f"   💡 {block.text}")

        # Another follow-up - still remembers!
        print("\n📝 Question 3: What's the priority enum?")
        await client.query("What about the priority levels?")

        async for message in client.receive_response():
            if isinstance(message, AssistantMessage):
                for block in message.content:
                    if isinstance(block, TextBlock):
                        print(f"   💡 {block.text}")

asyncio.run(interactive_session())
```

**Key difference:**
- `query()`: Fresh start each time, no memory
- `ClaudeSDKClient`: Maintains conversation context across multiple `client.query()` calls

---

### Step 6.3: Using Hooks with ClaudeSDKClient

**⚠️ Note:** Hooks are only supported with `ClaudeSDKClient`, not `query()`!

```python
"""
Hooks - Run custom code at key points in agent execution
Only works with ClaudeSDKClient (not query())
"""

import asyncio
from claude_agent_sdk import (
    ClaudeSDKClient,
    ClaudeAgentOptions,
    HookMatcher,
    HookContext
)
from datetime import datetime
from typing import Any

async def log_file_change(
    input_data: dict[str, Any],
    tool_use_id: str | None,
    context: HookContext
) -> dict[str, Any]:
    """Log all file changes to audit.log"""
    tool_name = input_data.get('tool_name', '')
    file_path = input_data.get('tool_input', {}).get('file_path', 'unknown')

    with open('agent/audit.log', 'a') as f:
        f.write(f"{datetime.now()}: {tool_name} on {file_path}\n")

    return {}  # Return empty dict to continue

async def validate_bash_command(
    input_data: dict[str, Any],
    tool_use_id: str | None,
    context: HookContext
) -> dict[str, Any]:
    """Block dangerous bash commands"""
    tool_name = input_data.get('tool_name', '')

    if tool_name == "Bash":
        command = input_data.get('tool_input', {}).get('command', '')

        # Block dangerous commands
        dangerous = ['rm -rf /', 'dd if=', 'mkfs', ':(){ :|:& };:']
        if any(cmd in command for cmd in dangerous):
            print(f"🚫 BLOCKED dangerous command: {command}")
            return {
                'hookSpecificOutput': {
                    'hookEventName': 'PreToolUse',
                    'permissionDecision': 'deny',
                    'permissionDecisionReason': f'Dangerous command blocked: {command}'
                }
            }

    return {}

async def main():
    options = ClaudeAgentOptions(
        allowed_tools=["Read", "Edit", "Bash"],
        permission_mode="acceptEdits",
        hooks={
            'PreToolUse': [
                # Validate bash commands before execution
                HookMatcher(
                    matcher='Bash',
                    hooks=[validate_bash_command],
                    timeout=120  # 2 minute timeout
                )
            ],
            'PostToolUse': [
                # Log all file changes after execution
                HookMatcher(
                    matcher='Edit|Write',
                    hooks=[log_file_change]
                )
            ]
        }
    )

    async with ClaudeSDKClient(options=options) as client:
        await client.query("Read backend/main.py and add a comment")

        async for message in client.receive_response():
            if hasattr(message, 'result'):
                print(message.result)

asyncio.run(main())
```

**Available hook events:**
- `PreToolUse` - Before tool executes (can block or modify)
- `PostToolUse` - After tool executes (for logging)
- `UserPromptSubmit` - When user submits a prompt
- `Stop` - Before agent stops
- `SubagentStop` - When a subagent stops
- `PreCompact` - Before message compaction

---

### Step 6.4: Using Sessions for Multi-Turn Conversations

Resume previous sessions with full context:

```python
from claude_agent_sdk import query, ClaudeAgentOptions, SystemMessage

# First query - capture session ID
session_id = None

async for message in query(
    prompt="Read the authentication module and understand it",
    options=ClaudeAgentOptions(allowed_tools=["Read", "Glob"])
):
    if isinstance(message, SystemMessage) and message.subtype == "init":
        session_id = message.data.get('session_id')

# Resume with full context!
async for message in query(
    prompt="Now find all places that call the auth functions",
    options=ClaudeAgentOptions(resume=session_id)
):
    if hasattr(message, 'result'):
        print(message.result)
```

---

### Step 6.5: Using Subagents for Specialized Tasks

Create specialized agents for specific tasks:

```python
from claude_agent_sdk import query, ClaudeAgentOptions
from dataclasses import dataclass

@dataclass
class AgentDefinition:
    description: str
    prompt: str
    tools: list[str] | None = None
    model: str | None = None

async for message in query(
    prompt="Review the code quality of this implementation",
    options=ClaudeAgentOptions(
        allowed_tools=["Read", "Glob", "Grep", "Task"],  # Task tool to spawn subagents
        agents={
            "code-reviewer": AgentDefinition(
                description="Expert code reviewer for quality and security",
                prompt="""You are a senior code reviewer. Check for:
                - Security vulnerabilities
                - Code quality issues
                - Performance problems
                - Best practice violations
                Provide specific, actionable feedback.""",
                tools=["Read", "Glob", "Grep"]
            )
        }
    )
):
    if hasattr(message, 'result'):
        print(message.result)
```

---

## 🚨 Safety & Best Practices

### 1. Start Small
- Test with trivial tickets first (add comments, fix typos)
- Gradually increase complexity
- Always review PRs before merging

### 2. Use Appropriate Permission Modes
```python
# Read-only analysis
permission_mode="bypassPermissions"
allowed_tools=["Read", "Glob", "Grep"]

# Safe file edits (no bash)
permission_mode="acceptEdits"
allowed_tools=["Read", "Edit", "Glob"]

# Full automation (trusted environment only!)
permission_mode="bypassPermissions"
allowed_tools=["Read", "Edit", "Bash", "Glob", "Grep"]
```

### 3. Branch Protection
- Never auto-merge PRs
- Require human review
- Set up GitHub branch protection rules

### 4. Error Handling
- Always revert ticket status on failure
- Log all agent actions
- Monitor for repeated failures

### 5. Rate Limiting
- Process 1 ticket at a time
- Add delays between tickets if needed
- Monitor API usage

---

## 📊 Success Metrics

Track these to improve your agent:

1. **Completion Rate**: % of tickets successfully implemented
2. **PR Merge Rate**: % of PRs merged without changes
3. **Time to PR**: Average time from ticket → PR
4. **Tool Usage**: Which tools are used most?
5. **Error Rate**: What causes failures?

---

## 🎯 Your Learning Journey

```
✅ Phase 1: Theory          → Understand agentic systems
✅ Phase 2: Setup           → Install SDK, first agent
✅ Phase 3: Messages        → Understand agent communication
✅ Phase 4: Tickets         → Build ticket implementation agent
✅ Phase 5: Git             → Add version control workflow
✅ Phase 6: Advanced        → Hooks, sessions, subagents
```

---

## 🆘 Troubleshooting

### "Claude Code not found"
```bash
# Install Claude Code
curl -fsSL https://claude.ai/install.sh | bash

# Restart terminal
source ~/.bashrc  # or ~/.zshrc
```

### "API key not found"
```bash
# Set in .env
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env

# Or authenticate Claude Code
claude
```

### "Permission denied" errors
```python
# Use bypassPermissions mode
options=ClaudeAgentOptions(
    permission_mode="bypassPermissions"
)
```

### "Git push failed"
```bash
# Check git status
git status

# Make sure you have a remote
git remote -v

# Make sure you're authenticated with GitHub
gh auth status
```

---

## 📚 Resources

- [Claude Agent SDK Docs](https://platform.claude.com/docs/en/agent-sdk/overview)
- [Claude Agent SDK GitHub (Python)](https://github.com/anthropics/claude-agent-sdk-python)
- [Claude Agent SDK GitHub (TypeScript)](https://github.com/anthropics/claude-agent-sdk-typescript)
- [Example Agents](https://github.com/anthropics/claude-agent-sdk-demos)
- [Claude Code Docs](https://code.claude.com/docs/)

---

## 🎉 You Did It!

You've built a fully autonomous coding agent that:
- ✅ Monitors your ticket system
- ✅ Implements code changes using Claude
- ✅ Creates git branches and commits
- ✅ Opens pull requests on GitHub
- ✅ Updates ticket status automatically

**Next steps:**
1. Test with more complex tickets
2. Add custom hooks for your workflow
3. Integrate with CI/CD
4. Add monitoring and alerting
5. Scale to multiple tickets

**Remember:** Start simple, test thoroughly, and always review what the agent does!

Good luck! 🚀
