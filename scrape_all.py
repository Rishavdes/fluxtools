import re
import json
import urllib.request
import concurrent.futures

def extract_skill(url):
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=10) as response:
            html = response.read().decode('utf-8')
            
            # The full content is likely inside the RSC payload for this specific page!
            # Look for "content":"..." in the payload
            matches = re.findall(r"self\.__next_f\.push\(\[1,\"(.*?)\"\]\)", html, re.DOTALL)
            for m in matches:
                decoded = m.replace("\\\"", "\"").replace("\\\\", "\\").replace("\\n", "\n")
                # regex to find title and content
                # the single page usually has the main skill object
                rules = re.findall(r"\"title\":\"(.*?)\",\"content\":\"(.*?)\"", decoded)
                for r in rules:
                    if len(r[1]) > 50: # valid content
                        return {
                            "name": r[0],
                            "content": r[1]
                        }
                        
            # fallback if RSC parsing fails: extract from DOM
            # The DOM has <div class="markdown-body"> or something similar
            return None
    except Exception as e:
        return None

# Read the full html to get all slugs
with open("/home/hacker/Desktop/new inovation/agent_skills_full.html", "r") as f:
    html = f.read()

slugs = set(re.findall(r"href=\"/agent-skills/([^/\"]+/[^/\"]+)\"", html))
print(f"Found {len(slugs)} unique skill slugs.")

skills = []
with concurrent.futures.ThreadPoolExecutor(max_workers=20) as executor:
    urls = [f"https://agentpedia.codes/agent-skills/{slug}" for slug in slugs]
    future_to_url = {executor.submit(extract_skill, url): url for url in urls}
    for i, future in enumerate(concurrent.futures.as_completed(future_to_url)):
        res = future.result()
        if res:
            skills.append(res)
        if (i+1) % 50 == 0:
            print(f"Processed {i+1}/{len(urls)}...")

print(f"Successfully extracted {len(skills)} full skills.")

# Load existing claudeSkills.json to merge
import os
existing_skills = []
if os.path.exists("src/data/claudeSkills.json"):
    with open("src/data/claudeSkills.json", "r") as f:
        existing_skills = json.load(f)

# Merge based on name
existing_names = set([s.get("name") for s in existing_skills])
added = 0
for s in skills:
    if s["name"] not in existing_names:
        # Generate tags from category slug
        slug = next((u for u in urls if s["name"].replace(" ", "-").lower() in u.lower()), "")
        cat = slug.split("/")[-2] if "/" in slug else "general"
        
        existing_skills.append({
            "id": f"skill-{len(existing_skills)+1}",
            "name": s["name"],
            "category": "agentpedia",
            "description": s["content"][:100].replace("\n", " ") + "...",
            "content": s["content"],
            "tags": [cat, "agentpedia"],
            "isCustom": False
        })
        added += 1

print(f"Added {added} new skills to the database.")

with open("src/data/claudeSkills.json", "w") as f:
    json.dump(existing_skills, f, indent=2)
    
print("Done!")
