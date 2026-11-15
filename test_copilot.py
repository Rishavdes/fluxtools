import asyncio
import httpx
import os

async def main():
    import sqlite3
    conn = sqlite3.connect("copilot-bridge/data/bridge.db")
    c = conn.cursor()
    # Get the token of the user
    c.execute("SELECT github_token FROM users WHERE username='deshwalrockstar'")
    row = c.fetchone()
    gh_token = row[0]
    
    from cryptography.fernet import Fernet
    # Need to decrypt gh_token!
    # LITELLM_MASTER_KEY is used as ENCRYPTION_KEY if set, default sk-copilot-bridge...
    # Actually I can just look at main.py to see how it's decrypted
    pass

asyncio.run(main())
