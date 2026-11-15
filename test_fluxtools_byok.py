#!/usr/bin/env python3
"""
FluxTools Copilot Bridge - Manual BYOK & Cross-Account Test Script
------------------------------------------------------------------
This script tests your 'cpb_' Copilot Bridge API Key or direct vendor keys
against the FluxTools AI backend server. It simulates external project
usage and cross-account requests.
"""

import os
import sys
import json
import urllib.request
import urllib.error

# Configuration
API_BASE_URL = os.getenv("FLUX_API_BASE_URL", "http://localhost:8000/v1")
# Replace with your cpb_ key or set FLUX_API_KEY environment variable
API_KEY = os.getenv("FLUX_API_KEY", "cpb_085b489f")
MODEL = "gpt-4o"

def test_fluxtools_api():
    print(f"🔬 FluxTools BYOK Test Script")
    print(f"==========================================")
    print(f"🌐 Backend URL : {API_BASE_URL}")
    print(f"🔑 API Key     : {API_KEY[:8]}...{API_KEY[-4:] if len(API_KEY) > 12 else ''}")
    print(f"🤖 Target Model: {MODEL}")
    print(f"==========================================\n")

    if not API_KEY or API_KEY == "YOUR_API_KEY_HERE":
        print("❌ Error: Please provide a valid FLUX_API_KEY (e.g., cpb_xxx, sk-ant-xxx, sk-xxx).")
        sys.exit(1)

    url = f"{API_BASE_URL}/chat/completions"
    
    # Standardize headers for FluxTools / OpenAI SDK compatibility
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "User-Agent": "FluxTools-Python-SDK-Test/1.0"
    }

    # Inject multi-provider headers exactly as the frontend/SDK does
    if API_KEY.startswith("cpb_") or API_KEY.startswith("ghu_") or API_KEY.startswith("gho_"):
        headers["Authorization"] = f"Bearer {API_KEY}"
        headers["x-github-token"] = API_KEY
    elif API_KEY.startswith("sk-ant-"):
        headers["x-api-key-claude"] = API_KEY
    elif API_KEY.startswith("AIza") or API_KEY.startswith("gemini-"):
        headers["x-api-key-gemini"] = API_KEY
    elif API_KEY.startswith("gsk_"):
        headers["x-api-key-groq"] = API_KEY
    else:
        # Default OpenAI or general Bearer token
        headers["Authorization"] = f"Bearer {API_KEY}"
        headers["x-api-key-openai"] = API_KEY

    payload = {
        "model": MODEL,
        "messages": [
            {"role": "system", "content": "You are a helpful AI assistant."},
            {"role": "user", "content": "Reply with 'FLUXTOOLS_OK' and a brief 1-sentence greeting if you can hear me."}
        ],
        "temperature": 0.7,
        "max_tokens": 50,
        "stream": False
    }

    print("📤 Sending chat completion request...")
    
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST"
    )

    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            status = response.getcode()
            res_body = response.read().decode("utf-8")
            data = json.loads(res_body)
            
            print(f"\n✅ SUCCESS! (HTTP Status: {status})")
            print("------------------------------------------")
            choice_text = data.get("choices", [{}])[0].get("message", {}).get("content", "")
            print(f"💬 AI Response: \"{choice_text.strip()}\"")
            print("------------------------------------------")
            print("🎉 Your API key is valid and fully functional across external projects!")

    except urllib.error.HTTPError as e:
        status = e.code
        err_body = e.read().decode("utf-8")
        print(f"\n❌ REQUEST FAILED (HTTP Status: {status})")
        print("------------------------------------------")
        
        try:
            err_json = json.loads(err_body)
            detail = err_json.get("detail") or err_json.get("error", {}).get("message") or err_body
        except Exception:
            detail = err_body

        print(f"⚠️ Error Detail: {detail}")
        print("------------------------------------------")
        
        # Diagnostic analysis for the user
        if "Failed to fetch Copilot token" in str(detail) or "active Copilot subscription" in str(detail):
            print("\n🔍 DIAGNOSTIC ANALYSIS:")
            print("1. Your 'cpb_' key is recognized by FluxTools and routed correctly to its creator's account.")
            print("2. HOWEVER, GitHub rejected the underlying OAuth token when attempting to exchange it for a Copilot session.")
            print("3. WHY: The GitHub account that created this key either:")
            print("   a) Has an expired GitHub OAuth login session (needs to re-link GitHub in My Account).")
            print("   b) Does not currently have an active GitHub Copilot subscription ($10/mo or Student Pack).")
            print("   c) Has exhausted daily pool quotas if falling back to the shared Token Pool.")
        elif status == 401:
            print("\n🔍 DIAGNOSTIC ANALYSIS:")
            print("• The API key provided was rejected or is inactive.")
            print("• Check that your key is active in Customize -> BYOK Studio.")
        elif status == 402:
            print("\n🔍 DIAGNOSTIC ANALYSIS:")
            print("• Daily Token Pool quota exceeded.")
            print("• Please connect your own GitHub Copilot or vendor API key.")
        elif status == 503 or status == 502:
            print("\n🔍 DIAGNOSTIC ANALYSIS:")
            print("• The FluxTools backend or upstream AI provider is currently unreachable.")
            print("• Ensure the backend server is running on port 8000.")
            
    except urllib.error.URLError as e:
        print(f"\n❌ CONNECTION ERROR: Could not connect to {API_BASE_URL}")
        print(f"⚠️ Reason: {e.reason}")
        print("👉 Make sure your FluxTools backend server is running (`npm run start:all` or `python main.py`).")
    except Exception as e:
        print(f"\n❌ UNEXPECTED ERROR: {str(e)}")

if __name__ == "__main__":
    test_fluxtools_api()
