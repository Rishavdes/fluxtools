import sqlite3
import jwt
import datetime
import requests

conn = sqlite3.connect('/home/hacker/Desktop/new inovation/copilot-bridge/data/bridge.db')
cursor = conn.cursor()
cursor.execute("SELECT id FROM users WHERE email='deshwalrockstar@gmail.com'")
user_id = cursor.fetchone()[0]

token = jwt.encode(
    {'sub': user_id, 'admin': True, 'exp': int((datetime.datetime.utcnow() + datetime.timedelta(days=1)).timestamp())},
    'copilot-bridge-secret-change-me-in-production',
    algorithm='HS256'
)

res = requests.get("http://localhost:8000/api/auth/me", headers={"Authorization": f"Bearer {token}"})
print(res.status_code)
print(res.json())
