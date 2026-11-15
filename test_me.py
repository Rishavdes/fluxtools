import requests
import json
from jose import jwt

token = jwt.encode({'sub': '37b8ac8b-9e97-4de3-bc6e-d9cfc122fe2c', 'admin': True, 'exp': 1785675441}, 'copilot-bridge-secret-change-me-in-production', algorithm='HS256')
res = requests.get("http://localhost:8000/api/auth/me", headers={"Authorization": f"Bearer {token}"})
print(res.status_code)
print(res.json())
