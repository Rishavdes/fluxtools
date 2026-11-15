import re

with open("copilot-bridge/server/main.py", "r") as f:
    content = f.read()

# Insert the new endpoint right before the list_models endpoint
insert_marker = '# ─── Models List ───'
new_endpoint = """
@app.get("/api/copilot/working-models")
async def get_working_models(user: UserModel = Depends(get_current_user)):
    default_models = ["gpt-4o", "gpt-4", "gpt-3.5-turbo", "claude-3.5-sonnet"]
    
    if not user.github_token:
        return {"models": default_models}
        
    try:
        gh_token = decrypt_token(user.github_token)
        if not gh_token:
            return {"models": default_models}
            
        copilot_token = await get_copilot_token(gh_token)
        
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://api.githubcopilot.com/models",
                headers={
                    "Authorization": f"Bearer {copilot_token}",
                    "Editor-Version": "vscode/1.85.0",
                    "Accept": "application/json"
                },
                timeout=5.0
            )
            
            if resp.status_code != 200:
                return {"models": default_models}
                
            data = resp.json()
            models = [m["id"] for m in data.get("data", [])]
            working_models = []
            
            async def check_model(m):
                try:
                    res = await client.post(
                        "https://api.githubcopilot.com/chat/completions",
                        headers={
                            "Authorization": f"Bearer {copilot_token}",
                            "Editor-Version": "vscode/1.85.0",
                            "Content-Type": "application/json"
                        },
                        json={
                            "model": m,
                            "messages": [{"role": "user", "content": "hi"}],
                            "stream": False,
                            "max_tokens": 1
                        },
                        timeout=5.0
                    )
                    if res.status_code == 200:
                        working_models.append(m)
                except Exception:
                    pass
                    
            await asyncio.gather(*(check_model(m) for m in models))
            
            if not working_models:
                return {"models": default_models}
                
            return {"models": list(set(working_models))}
    except Exception as e:
        print("Error checking models:", e)
        return {"models": default_models}

"""

if insert_marker in content:
    new_content = content.replace(insert_marker, new_endpoint + insert_marker)
    with open("copilot-bridge/server/main.py", "w") as f:
        f.write(new_content)
    print("Success")
else:
    print("Failed")
