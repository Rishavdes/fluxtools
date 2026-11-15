import requests

token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIzN2I4YWM4Yi05ZTk3LTRkZTMtYmM2ZS1kOWNmYzEyMmZlMmMiLCJhZG1pbiI6dHJ1ZSwiZXhwIjoxNzg1Njc1NDQxfQ.Un7_dg4AS86j0A4ig3c6-KqmBBiQLpmFL8LJ6H1jFd8"
headers = {"Authorization": f"Bearer {token}"}
base_url = "http://localhost:8000/api"

# Test Blog Creation
res = requests.post(f"{base_url}/admin/blogs", json={
    "title": "Welcome to the New Admin Panel",
    "slug": "welcome-admin-panel",
    "description": "We just shipped the new God-Mode features.",
    "content": "## Hello World!\n\nThis is a test blog post from the new DB.",
    "category": "Product Update",
    "is_published": True
}, headers=headers)
print("Create Blog:", res.status_code, res.json())

# Test Announcement Creation
res = requests.post(f"{base_url}/admin/announcements", json={
    "message": "System Maintenance in 1 Hour",
    "type": "warning"
}, headers=headers)
print("Create Announcement:", res.status_code, res.json())

# Test Public Endpoints
res = requests.get(f"{base_url}/blogs")
print("Public Blogs:", res.status_code, len(res.json()))

res = requests.get(f"{base_url}/announcements/active")
print("Public Announcements:", res.status_code, res.json())

