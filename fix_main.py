import os

with open('copilot-bridge/server/main.py', 'r') as f:
    content = f.read()

content = content.replace(
    'user.github_token or os.getenv("LITELLM_MASTER_KEY", "sk-copilot-bridge")',
    'decrypt_token(user.github_token) or os.getenv("LITELLM_MASTER_KEY", "sk-copilot-bridge")'
)

content = content.replace(
    'user.github_token = req.github_token  # In production, encrypt this',
    'user.github_token = encrypt_token(req.github_token)  # Encrypted in DB'
)

content = content.replace(
    'github_token=req.github_token,',
    'github_token=encrypt_token(req.github_token),'
)

content = content.replace(
    '@app.post("/api/keys", response_model=ApiKeyResponse)\nasync def create_api_key(\n    req: ApiKeyCreateRequest,\n    user: UserModel = Depends(get_current_user),',
    '@app.post("/api/keys", response_model=ApiKeyResponse)\n@limiter.limit("10/minute")\nasync def create_api_key(\n    req: ApiKeyCreateRequest,\n    request: Request,\n    user: UserModel = Depends(get_current_user),'
)

content = content.replace(
    '@app.post("/v1/chat/completions")\nasync def chat_completions(\n    req: ChatCompletionRequest,\n    request: Request,',
    '@app.post("/v1/chat/completions")\n@limiter.limit("100/minute")\nasync def chat_completions(\n    req: ChatCompletionRequest,\n    request: Request,'
)


with open('copilot-bridge/server/main.py', 'w') as f:
    f.write(content)
print("done")
