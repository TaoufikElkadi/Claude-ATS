# Automated Ticket-to-PR Agent Architecture

## Overview
Design an automated agent using the Claude Agent SDK that monitors the ticket system, picks up open tickets, implements the required changes, and creates pull requests.

**Answer: YES, this is absolutely possible with the Claude Agent SDK.**

---

## Architecture Components

### 1. **Ticket Monitoring Service**
A background service that periodically polls the tickets API for new "open" tickets.

```
┌─────────────────────────────────────────┐
│     Ticket Monitoring Service          │
│  - Polls GET /tickets every N minutes  │
│  - Filters for status="open"           │
│  - Prioritizes by priority field       │
│  - Maintains queue of tickets to work  │
└─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│     Claude Agent (Main Worker)          │
│  - Picks up one ticket at a time       │
│  - Updates ticket status to            │
│    "in_progress" via PATCH /tickets    │
└─────────────────────────────────────────┘
                    │
                    ▼
        ┌───────────┴───────────┐
        │                       │
        ▼                       ▼
┌──────────────┐      ┌──────────────────┐
│ Git Workflow │      │  Implementation  │
│   Manager    │      │     Agent        │
└──────────────┘      └──────────────────┘
        │                       │
        │                       │
        └───────────┬───────────┘
                    ▼
        ┌───────────────────────┐
        │  PR Creation Service  │
        │  (GitHub/GitLab API)  │
        └───────────────────────┘
```

### 2. **Claude Agent SDK Integration**

The Claude Agent SDK provides the autonomous capabilities to:
- **Understand ticket requirements** from the description field
- **Explore the codebase** to understand existing patterns
- **Generate implementation code** for both backend and frontend
- **Write tests** (if applicable)
- **Self-review code** before committing
- **Create meaningful commit messages** from ticket context

**Key SDK Components to Use:**
```python
from anthropic import Anthropic
from anthropic.types.beta import BetaMessage, BetaTextBlock, BetaToolUseBlock

# Agent loop with tools:
- ReadFileTool: Explore existing code
- EditFileTool: Make changes to files
- BashTool: Run git commands, tests, linting
- SearchTool: Find relevant code patterns
```

### 3. **Workflow Orchestration**

```python
# High-level workflow
class TicketAgent:
    def __init__(self):
        self.client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
        self.ticket_api = "http://localhost:8000"

    async def run_cycle(self):
        """Main agent loop"""
        # 1. Fetch open tickets
        tickets = await self.get_open_tickets()

        # 2. Select ticket (by priority, FIFO, etc.)
        ticket = self.select_next_ticket(tickets)

        # 3. Update ticket status to "in_progress"
        await self.update_ticket_status(ticket.ticket_id, "in_progress")

        # 4. Create feature branch
        branch_name = f"ticket-{ticket.ticket_id[:8]}"
        self.git_create_branch(branch_name)

        # 5. Run Claude Agent to implement changes
        success = await self.implement_ticket(ticket)

        if success:
            # 6. Create PR
            pr_url = await self.create_pull_request(ticket, branch_name)

            # 7. Update ticket with PR link (store in description or new field)
            await self.update_ticket_status(ticket.ticket_id, "completed")
        else:
            # 8. Handle failure
            await self.update_ticket_status(ticket.ticket_id, "open")
            # Log error, notify humans, etc.
```

### 4. **Git Workflow Manager**

```python
class GitWorkflowManager:
    def create_feature_branch(self, ticket_id, ticket_title):
        """Create feature branch from main"""
        branch_name = self.generate_branch_name(ticket_id, ticket_title)
        # Example: "feature/add-dark-mode-7115fe7f"

        subprocess.run(["git", "checkout", "main"])
        subprocess.run(["git", "pull", "origin", "main"])
        subprocess.run(["git", "checkout", "-b", branch_name])

        return branch_name

    def commit_changes(self, ticket):
        """Create commit with ticket context"""
        commit_msg = f"""
        {ticket.title}

        {ticket.description}

        Ticket-ID: {ticket.ticket_id}
        Priority: {ticket.priority}

        Co-Authored-By: Claude Agent <agent@yourcompany.com>
        """
        subprocess.run(["git", "add", "."])
        subprocess.run(["git", "commit", "-m", commit_msg])

    def push_and_create_pr(self, branch_name, ticket):
        """Push branch and create PR via GitHub API"""
        subprocess.run(["git", "push", "-u", "origin", branch_name])

        # Use GitHub API or CLI
        pr_body = f"""
        ## Ticket Details
        - **ID**: {ticket.ticket_id}
        - **Priority**: {ticket.priority}
        - **Status**: {ticket.status}

        ## Description
        {ticket.description}

        ## Changes
        [Auto-generated by Claude Agent]

        Closes #{ticket.ticket_id}
        """

        # Using gh CLI:
        result = subprocess.run([
            "gh", "pr", "create",
            "--title", ticket.title,
            "--body", pr_body,
            "--base", "main",
            "--head", branch_name
        ])
```

### 5. **Implementation Agent (Claude SDK)**

```python
async def implement_ticket(self, ticket: Ticket) -> bool:
    """
    Use Claude Agent SDK to autonomously implement the ticket.
    The agent has access to tools and can iterate until complete.
    """

    system_prompt = f"""
    You are an autonomous coding agent. Your task is to implement the following ticket:

    Title: {ticket.title}
    Description: {ticket.description}
    Priority: {ticket.priority}

    You have access to the codebase and tools to:
    - Read files
    - Edit files
    - Run tests
    - Execute bash commands

    Follow these guidelines:
    1. Explore the codebase to understand existing patterns
    2. Implement the feature according to the ticket description
    3. Write clean, maintainable code matching existing style
    4. Run tests to ensure nothing breaks
    5. When complete, respond with IMPLEMENTATION_COMPLETE

    Project structure:
    - Backend: /todo-app/backend (FastAPI + SQLite)
    - Frontend: /todo-app/frontend (Next.js + TypeScript)
    """

    messages = [{"role": "user", "content": "Please implement the ticket."}]

    # Agent loop with tools
    max_iterations = 50
    for i in range(max_iterations):
        response = self.client.messages.create(
            model="claude-sonnet-4-5-20251101",
            max_tokens=4096,
            system=system_prompt,
            messages=messages,
            tools=self.get_tools(),  # File read/write, bash, search
        )

        # Handle tool calls
        if response.stop_reason == "tool_use":
            tool_results = await self.execute_tools(response.content)
            messages.append({"role": "assistant", "content": response.content})
            messages.append({"role": "user", "content": tool_results})
        else:
            # Check if implementation is complete
            if "IMPLEMENTATION_COMPLETE" in response.content[0].text:
                return True
            messages.append({"role": "assistant", "content": response.content})

    return False  # Failed to complete in max iterations
```

---

## Detailed Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                     AUTOMATED AGENT SYSTEM                        │
└──────────────────────────────────────────────────────────────────┘

┌─────────────────┐
│  Cron/Scheduler │  (Every 5 minutes)
└────────┬────────┘
         │
         ▼
┌────────────────────────────────────────────────────────────────┐
│                   Ticket Monitoring Service                     │
│  - GET http://localhost:8000/tickets                           │
│  - Filter: status == "open"                                    │
│  - Sort by: priority (high → medium → low)                     │
└────────┬───────────────────────────────────────────────────────┘
         │
         │ Found open ticket
         ▼
┌────────────────────────────────────────────────────────────────┐
│              Ticket Selection & Lock                            │
│  - Select highest priority ticket                              │
│  - PATCH /tickets/{id} → status: "in_progress"                 │
│  - Prevent other agents from picking same ticket               │
└────────┬───────────────────────────────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────────────────────────────┐
│                    Git Branch Creation                          │
│  1. git checkout main                                          │
│  2. git pull origin main                                       │
│  3. git checkout -b feature/ticket-{ticket_id}                 │
└────────┬───────────────────────────────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────────────────────────────┐
│              Claude Agent SDK Implementation                    │
│                                                                 │
│  ┌──────────────────────────────────────────────────┐         │
│  │  Phase 1: Understanding                          │         │
│  │  - Read ticket description                       │         │
│  │  - Explore relevant files (backend/frontend)     │         │
│  │  - Understand existing patterns                  │         │
│  └──────────────────────────────────────────────────┘         │
│                        │                                        │
│                        ▼                                        │
│  ┌──────────────────────────────────────────────────┐         │
│  │  Phase 2: Implementation                         │         │
│  │  - Modify backend (if needed)                    │         │
│  │    → models.py, main.py, etc.                    │         │
│  │  - Modify frontend (if needed)                   │         │
│  │    → components, pages, API client               │         │
│  │  - Update TypeScript types                       │         │
│  └──────────────────────────────────────────────────┘         │
│                        │                                        │
│                        ▼                                        │
│  ┌──────────────────────────────────────────────────┐         │
│  │  Phase 3: Validation                             │         │
│  │  - Run linting: npm run lint                     │         │
│  │  - Run tests: pytest (if exists)                 │         │
│  │  - Check TypeScript: tsc --noEmit                │         │
│  └──────────────────────────────────────────────────┘         │
│                        │                                        │
│                        ▼                                        │
│  ┌──────────────────────────────────────────────────┐         │
│  │  Phase 4: Self-Review                            │         │
│  │  - Review changes made                           │         │
│  │  - Verify ticket requirements met                │         │
│  │  - Check for edge cases                          │         │
│  └──────────────────────────────────────────────────┘         │
└────────┬───────────────────────────────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────────────────────────────┐
│                    Git Commit & Push                            │
│  1. git add .                                                  │
│  2. git commit -m "[Ticket #{id}] {title}\n\n{description}"    │
│  3. git push -u origin feature/ticket-{ticket_id}              │
└────────┬───────────────────────────────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────────────────────────────┐
│                   Pull Request Creation                         │
│  Using GitHub CLI (gh) or GitHub API:                          │
│  - Create PR from feature branch → main                        │
│  - Title: {ticket.title}                                       │
│  - Body: Ticket details + changes summary                      │
│  - Labels: "automated", priority-{priority}                    │
│  - Assignee: (optional) assign to team                         │
└────────┬───────────────────────────────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────────────────────────────┐
│                 Update Ticket Status                            │
│  SUCCESS:                                                       │
│    - PATCH /tickets/{id} → status: "completed"                 │
│    - Add PR URL to ticket description/comments                 │
│                                                                 │
│  FAILURE:                                                       │
│    - PATCH /tickets/{id} → status: "open"                      │
│    - Log error details                                         │
│    - Notify humans for review                                  │
└────────────────────────────────────────────────────────────────┘
```

---

## Prerequisites for Implementation

### 1. **Git Repository Setup** (REQUIRED - Currently Missing)
```bash
cd /Users/taouf/AgentsLab/ATS/todo-app
git init
git add .
git commit -m "Initial commit"

# Create GitHub repo and link
gh repo create todo-app --private --source=. --remote=origin
git push -u origin main
```

### 2. **GitHub CLI or API Setup**
```bash
# Install GitHub CLI
brew install gh

# Authenticate
gh auth login

# Test PR creation
gh pr create --help
```

### 3. **Python Dependencies for Agent**
```txt
# Add to requirements.txt:
anthropic>=0.18.0
httpx>=0.24.0
python-dotenv>=1.0.0
PyGithub>=2.1.0  # Alternative to gh CLI
```

### 4. **Environment Variables**
```bash
# .env file for agent
ANTHROPIC_API_KEY=sk-ant-...
GITHUB_TOKEN=ghp_...
TICKETS_API_URL=http://localhost:8000
REPO_PATH=/Users/taouf/AgentsLab/ATS/todo-app
GITHUB_REPO=yourusername/todo-app
```

### 5. **Database Schema Enhancement** (Optional)
Consider adding a `pr_url` field to tickets table:
```sql
ALTER TABLE tickets ADD COLUMN pr_url TEXT;
```

---

## Example: Ticket Lifecycle

### Current Ticket Example
```json
{
  "ticket_id": "291af2bf-6469-490e-9d43-b58776514735",
  "title": "Add due date field to todos",
  "description": "Users want to set due dates for their todos. Add a 'due_date' field to the todo model (optional datetime). Display it in the TodoItem component. Update the API to accept due_date in create/update endpoints.",
  "status": "open",
  "priority": "medium",
  "created_at": "2026-01-09T17:14:32.123456",
  "completed_at": null
}
```

### Agent Would:

1. **Understand Requirements:**
   - Add `due_date` field to backend Todo model
   - Update API endpoints (POST, PATCH)
   - Update frontend TypeScript types
   - Modify TodoItem component to display due date
   - Add due date input to todo creation form

2. **Make Changes:**
   ```python
   # backend/models.py
   class Todo(TodoBase):
       id: str
       completed: bool
       createdAt: str
       dueDate: Optional[str] = None  # ADD THIS

   # frontend/types/todo.ts
   export interface Todo {
       id: string;
       text: string;
       completed: boolean;
       createdAt: string;
       dueDate?: string;  // ADD THIS
   }
   ```

3. **Create PR:**
   - Branch: `feature/add-due-date-291af2bf`
   - Commit: "[Ticket #291af2bf] Add due date field to todos"
   - PR with full context

---

## Safety Considerations

### 1. **Ticket Validation**
- Ensure ticket descriptions are clear and actionable
- Flag ambiguous tickets for human review
- Set max complexity threshold (e.g., skip tickets requiring >10 file changes)

### 2. **Code Review Requirements**
- PRs created by agent should NEVER auto-merge
- Require human review before merging to main
- Set up branch protection rules on GitHub

### 3. **Testing**
- Agent should run existing tests before committing
- If tests fail, mark ticket as needing human intervention
- Consider running tests in CI/CD as additional safety

### 4. **Rollback Plan**
- All changes are in PRs, so easy to reject
- Ticket status can be reverted to "open"
- Git branches can be deleted if implementation fails

### 5. **Rate Limiting**
- Limit agent to 1 ticket per hour initially
- Monitor quality of implementations
- Scale up as confidence increases

---

## Alternative Architectures

### Option A: Webhook-Driven (Real-time)
Instead of polling, use webhooks when new tickets are created:
```
User creates ticket → Webhook fires → Agent picks up immediately
```
**Pros:** Instant response
**Cons:** More complex infrastructure

### Option B: Manual Trigger (On-Demand)
Agent only runs when explicitly triggered:
```bash
python ticket_agent.py --ticket-id 291af2bf
```
**Pros:** Full control, safer for testing
**Cons:** Not fully automated

### Option C: Hybrid (Recommended for Start)
- Polling for "open" tickets every hour
- Manual trigger available for high-priority tickets
- Gradual automation as system proves reliable

---

## Implementation Phases

### Phase 1: Foundation (Week 1)
- [ ] Initialize git repository
- [ ] Set up GitHub repo and authentication
- [ ] Create basic agent script with Claude SDK
- [ ] Test agent on simple ticket (e.g., "fix typo in README")

### Phase 2: Core Workflow (Week 2)
- [ ] Implement ticket polling service
- [ ] Add git branch creation logic
- [ ] Integrate Claude Agent SDK for code generation
- [ ] Create PR via GitHub API/CLI

### Phase 3: Safety & Validation (Week 3)
- [ ] Add linting/testing checks
- [ ] Implement ticket status updates
- [ ] Add error handling and logging
- [ ] Create rollback mechanisms

### Phase 4: Production Hardening (Week 4)
- [ ] Add monitoring and alerting
- [ ] Implement rate limiting
- [ ] Create dashboard for agent activity
- [ ] Document agent capabilities and limitations

---

## Success Metrics

1. **Ticket Resolution Rate:** % of tickets successfully implemented
2. **PR Merge Rate:** % of agent-created PRs that get merged
3. **Implementation Accuracy:** Human review scores
4. **Time to PR:** Average time from ticket creation to PR
5. **Error Rate:** % of tickets that fail/require human intervention

---

## Tools & Technologies Stack

```yaml
Core Agent:
  - Claude Agent SDK (Anthropic)
  - Python 3.11+

Ticket System:
  - FastAPI (existing)
  - SQLite (existing)

Git Integration:
  - GitHub CLI (gh)
  - PyGithub (Python library)
  - GitPython (for git operations)

Orchestration:
  - Cron (simple polling)
  - OR: Celery (task queue)
  - OR: Temporal (workflow engine)

Monitoring:
  - Logging (Python logging module)
  - Optional: Prometheus + Grafana
```

---

## Critical Files to Create/Modify

### New Files:
1. `agent/ticket_agent.py` - Main agent orchestrator
2. `agent/git_manager.py` - Git operations wrapper
3. `agent/claude_worker.py` - Claude SDK integration
4. `agent/config.py` - Configuration management
5. `agent/requirements.txt` - Agent dependencies
6. `.github/workflows/agent-pr-checks.yml` - CI for agent PRs

### Files to Modify:
1. `backend/tickets_models.py` - Add `pr_url` field (optional)
2. `backend/main.py` - Add endpoint to link tickets to PRs (optional)
3. `README.md` - Document agent setup and usage

---

## Next Steps

To proceed with implementation:

1. **Initialize Git** - Set up repository structure
2. **Create prototype** - Test Claude Agent SDK with simple ticket
3. **Iterate** - Start with manual triggers, move to automation
4. **Monitor & improve** - Track success rate and refine prompts

Would you like me to help with any specific phase of this implementation?
