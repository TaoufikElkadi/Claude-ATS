import asyncio
from claude_agent_sdk import query, ClaudeAgentOptions, AssistantMessage, SystemMessage, ResultMessage

async def main():

    print("=" * 60)
    print("Hello Agent - Full Message Logging")
    print("=" * 60)

    async for message in query(
        prompt="Review backend/tickets_models.py and explain the ticket status flow",
        options=ClaudeAgentOptions(
            allowed_tools=["Bash", "Glob", "Read"],
            permission_mode="bypassPermissions"
        )
    ):
        if isinstance(message, SystemMessage):
            if message.subtype == "init":
                print(f"\n🚀 Session started\n")
            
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