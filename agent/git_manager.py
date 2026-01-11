import subprocess
from pathlib import Path
from typing import Tuple


class GitManager:
    def __init__(self, repo_path: str = ".."):
        self.repo_path = Path(repo_path).resolve()

    def run_git_command(self, *args) -> Tuple[int, str, str]:

        result = subprocess.run(
            ["git", "-C", str(self.repo_path)] + list(args),
            capture_output=True,
            text=True
        )
        return result.returncode, result.stdout.strip(), result.stderr.strip()

    def get_current_branch(self) -> str:
        returncode, stdout, stderr = self.run_git_command("branch", "--show-current")
        if returncode != 0:
            raise Exception(f"Failed to get current branch: {stderr}")
        return stdout

    def create_feature_branch(self, ticket_id: str, ticket_title: str) -> str:
        """Create a new feature branch for the ticket.
        Format: feature/short-title-shortid
        """
        clean_title = "".join(c if c.isalnum() or c == " " else "" for c in ticket_title.lower())
        clean_title = "-".join(clean_title.split())[:40]

        short_id = ticket_id[:8]
        branch_name = f"feature/{clean_title}-{short_id}new"

        print(f"   🌿 Creating branch: {branch_name}")
        self.run_git_command("checkout", "main")
        self.run_git_command("pull", "origin", "main")
    
        returncode, stdout, stderr = self.run_git_command("checkout", "-b", branch_name)
        
        if returncode != 0:
            raise Exception(f"Failed to create branch: {stderr}")

        print(f"   ✅ Branch created: {branch_name}")
        return branch_name

    def has_changes(self) -> bool:
        returncode, stdout, _ = self.run_git_command("status", "--porcelain")
        return bool(stdout)

    def commit_changes(self, ticket_id: str, title: str, description: str) -> bool:

        if not self.has_changes():
            print("   ℹ️  No changes to commit")
            return False

        print("   ➕ Staging changes...")
        self.run_git_command("add", ".")

        commit_message = f"""[Ticket #{ticket_id[:8]}] {title}

{description}

Ticket-ID: {ticket_id}

Co-Authored-By: Claude Agent <agent@anthropic.com>
"""

        print("   💾 Creating commit...")
        returncode, stdout, stderr = self.run_git_command("commit", "-m", commit_message)
        if returncode != 0:
            raise Exception(f"Failed to commit: {stderr}")

        print(f"   ✅ Commit created")
        return True

    def push_branch(self, branch_name: str) -> bool:
        """Push the branch to origin"""
        print(f"   ⬆️  Pushing branch {branch_name}...")
        returncode, stdout, stderr = self.run_git_command("push", "-u", "origin", branch_name)
        if returncode != 0:
            print(f"   ❌ Failed to push: {stderr}")
            return False

        print(f"   ✅ Branch pushed successfully")
        return True


if __name__ == "__main__":
    git = GitManager()
    print(f"Repository: {git.repo_path}")
    print(f"Current branch: {git.get_current_branch()}")
    print(f"Has changes: {git.has_changes()}")

    
    