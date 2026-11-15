import re
import json
import os

with open("/home/hacker/Desktop/new inovation/agent_skills_full.html", "r") as f:
    html = f.read()

# Split by card
cards = html.split("rules-module__5Y37nG__card\"")[1:]

skills = []
for i, card in enumerate(cards):
    title_match = re.search(r"<h3[^>]*>(.*?)</h3>", card)
    title = title_match.group(1) if title_match else "Unknown"
    title = re.sub(r"<[^>]+>", "", title)
    
    preview_match = re.search(r"class=\"rules-module__5Y37nG__cardPreview\">(.*?)(?:</div></div>|$)", card)
    content = preview_match.group(1) if preview_match else ""
    # Strip HTML tags
    content = re.sub(r"<[^>]+>", "", content)
    # decode common html entities
    content = content.replace("&#x27;", "'").replace("&quot;", "\"").replace("&lt;", "<").replace("&gt;", ">").replace("&amp;", "&")
    
    tags = re.findall(r"<span class=\"rules-module__5Y37nG__tag\">(.*?)</span>", card)
    tags = [t for t in tags if not t.startswith("+")]
    tags.append("agentpedia")
    
    watermarked_content = "=agentpedia\n\n" + content
    
    skills.append({
        "id": f"agentpedia-{i}",
        "name": title,
        "category": "agentpedia",
        "description": content[:100] + "...",
        "content": watermarked_content,
        "tags": tags,
        "isCustom": False
    })

print(f"Sample 0: {skills[0]['name']} - {skills[0]['content'][:50]}")

existing = []
if os.path.exists("src/data/claudeSkills.json"):
    with open("src/data/claudeSkills.json", "r") as f:
        existing = json.load(f)

# Remove old agentpedia skills if any
existing = [s for s in existing if s.get("category") != "agentpedia"]

final_skills = existing + skills

with open("src/data/claudeSkills.json", "w") as f:
    json.dump(final_skills, f, indent=2)

print(f"Total skills in DB: {len(final_skills)}")
