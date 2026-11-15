import requests
import time

CLIENT_ID = "01ab8ac9400c4e429b23"

def main():
    # Request device code
    resp = requests.post(
        "https://github.com/login/device/code",
        headers={"Accept": "application/json"},
        data={"client_id": CLIENT_ID, "scope": "read:user user:email"}
    )
    if resp.status_code != 200:
        print("Failed to start device flow:", resp.text)
        return
        
    data = resp.json()
    print("\n" + "="*50)
    print("ACTION REQUIRED!")
    print(f"1. Open this URL: {data['verification_uri']}")
    print(f"2. Enter this code: {data['user_code']}")
    print("Waiting for authorization (press Ctrl+C to cancel)...")
    print("="*50 + "\n")
    
    # Poll for token
    while True:
        time.sleep(data["interval"])
        poll_resp = requests.post(
            "https://github.com/login/oauth/access_token",
            headers={"Accept": "application/json"},
            data={
                "client_id": CLIENT_ID,
                "device_code": data["device_code"],
                "grant_type": "urn:ietf:params:oauth:grant-type:device_code"
            }
        )
        poll_data = poll_resp.json()
        
        if "access_token" in poll_data:
            print("\nSUCCESS! Here is your Copilot Token:")
            print("\n" + poll_data["access_token"] + "\n")
            print("Copy the token above and paste it into the Copilot Bridge Dashboard.")
            break
        elif poll_data.get("error") == "authorization_pending":
            continue
        elif poll_data.get("error") == "slow_down":
            time.sleep(5)
        else:
            print("\nError or expired:", poll_data)
            break

if __name__ == "__main__":
    main()
