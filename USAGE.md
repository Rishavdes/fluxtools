# FluxTools user guide

## From signup to your first API request

> [!WARNING]
> **This is the intended workflow for a correctly configured installation.** Local social-login callbacks, Copilot authorization and live inference have not yet been verified end to end in this release. If a step fails, use the troubleshooting table—do not assume that a key or a successful GitHub login proves model access.

### Step 1 · Open Copilot Bridge

With both frontend and backend running, visit:

```text
http://localhost:5174/copilot-bridge/auth
```

Or choose **Copilot API** from the navigation. The original application uses a separate bridge/dashboard route from its public landing page.

### Step 2 · Create your FluxTools account

1. Select **Sign up** on the authentication screen.
2. Enter an email address, a username and a new password meeting the form's requirements.
3. Submit the form. On success, the app should establish your local session and open the dashboard.
4. If you return later, choose **Sign in** and enter your **username**, not your email, where the form requests a username.

Use a password unique to this installation. You do not enter your GitHub password into FluxTools. GitHub/Google social-login buttons require separate OAuth configuration and should not be assumed to work simply because local signup is available.

### Step 3 · Connect your GitHub account

1. Find **Auto-Connect via GitHub** or the account-connection action in the dashboard.
2. Start the connection and keep the FluxTools page open.
3. Open the GitHub verification link shown by the application.
4. Enter the displayed device code **on GitHub**, check the requesting application and permissions, and approve only if you trust them.
5. Return to FluxTools while its backend polls for the result.

A device code is temporary. Do not publish it, screenshot it into an issue, or send it to someone else. If it expires, start a new flow.

**Configuration distinction:** Device Flow needs an authorized application client ID with Device Flow enabled; it does not need a localhost callback URI or a distributed client secret. Browser social login uses registered callbacks and different configuration. The original device implementation contains a provider-specific editor application identifier; replacing it with an owned app still requires compatibility validation. Do not reuse third-party application identities without authorization.

### Step 4 · Verify account eligibility

A successful GitHub approval is only the first check. The backend must also verify that this authorization can access the requested Copilot services. Eligibility depends on your plan, organization policy, provider permissions and application support.

**GitHub login ≠ Copilot access ≠ a successful model response.**

### Step 5 · Create a bridge API key

After the installation confirms a usable connected account:

1. Open **Docs & Setup → API Keys** or the corresponding key-management section.
2. Choose the create/generate-key action and give the key a descriptive name, such as `local-development`.
3. Copy the key through the dashboard's key-copy control and store it privately.
4. Bridge keys use the `cpb_` prefix. They are not GitHub personal access tokens or GitHub OAuth application secrets.
5. Create a different key per client where possible. Revoke a key if it is exposed or no longer needed.

A key authenticates to **this FluxTools installation**. It does not grant model access by itself and will not automatically work against a different server or database.

### Step 6 · Discover available models

Set the key in your terminal, not in source code. In Bash, this avoids echoing it while you type:

```bash
read -rsp "FluxTools API key: " FLUXTOOLS_API_KEY; echo
export FLUXTOOLS_API_KEY
export FLUXTOOLS_BASE_URL="http://localhost:5174/v1"

curl --fail-with-body "$FLUXTOOLS_BASE_URL/models" \
  -H "Authorization: Bearer $FLUXTOOLS_API_KEY"
```

Use a model identifier returned by **your configured backend** and supported for chat. Do not infer access from a model name displayed in a historical screenshot. An empty list or an upstream error needs investigation before sending chat requests.

### Step 7 · Send a request

The examples below require a working inference backend and a valid accessible model. They are usage examples, not live-tested output for the unfinished localhost integration.

## Use your API key

### Terminal · cURL

```bash
read -rp "Available chat model ID: " FLUXTOOLS_MODEL
export FLUXTOOLS_MODEL

# Construct JSON safely instead of interpolating untrusted text into JSON.
python -c 'import json,os; print(json.dumps({"model":os.environ["FLUXTOOLS_MODEL"],"messages":[{"role":"user","content":"Explain what an API is in two sentences."}],"stream":False}))' \
  | curl --fail-with-body "$FLUXTOOLS_BASE_URL/chat/completions" \
      -H "Authorization: Bearer $FLUXTOOLS_API_KEY" \
      -H "Content-Type: application/json" \
      --data-binary @-
```

A successful OpenAI-style response should contain assistant content under `choices`. A provider error is not a successful model response.

### Python · OpenAI client

```bash
python -m pip install openai
```

```python
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["FLUXTOOLS_API_KEY"],
    base_url=os.environ.get("FLUXTOOLS_BASE_URL", "http://localhost:5174/v1"),
)

response = client.chat.completions.create(
    model=os.environ["FLUXTOOLS_MODEL"],
    messages=[{"role": "user", "content": "Explain what an API is in two sentences."}],
    stream=False,
)
print(response.choices[0].message.content)
```

### Node.js · OpenAI client

In a separate client project:

```bash
npm install openai
```

```javascript
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.FLUXTOOLS_API_KEY,
  baseURL: process.env.FLUXTOOLS_BASE_URL || 'http://localhost:5174/v1',
});

const response = await client.chat.completions.create({
  model: process.env.FLUXTOOLS_MODEL,
  messages: [{ role: 'user', content: 'Explain what an API is in two sentences.' }],
  stream: false,
});

console.log(response.choices[0].message.content);
```

Keep these examples server-side or in your local terminal. Do not embed private keys in a public frontend, README or Git commit. The examples cover basic chat only; compatibility with every OpenAI API feature is not guaranteed.

### Other clients and IDEs

For a client that supports a custom OpenAI-compatible provider, configure:

| Setting | Value |
| :--- | :--- |
| Base URL | `http://localhost:5174/v1` while the frontend proxy is running |
| API key | Your installation's private `cpb_…` key |
| Model | An accessible chat-model ID returned by your backend |

Specific IDE/plugin compatibility must be tested. `localhost` means the machine running that client—not necessarily your FluxTools machine. A cloud service cannot reach your laptop through its own `localhost`; do not expose the development server just to work around this.

After testing, clear the shell credential when no longer needed:

```bash
unset FLUXTOOLS_API_KEY
```

---

## Troubleshooting

| Symptom | What to check |
| :--- | :--- |
| Port5174 already in use | Identify the process using the terminal instructions, stop only a process you recognize, and retry. Do not silently change OAuth origins. |
| Frontend loads; account/API requests fail | Confirm backend8000 is running and inspect sanitized backend errors. |
| Signup fails | Read the form's validation error; check duplicate username/email and backend availability. Don't repeatedly create accounts. |
| Sign-in fails | Use the expected username/password. A different or fresh local database has different accounts. |
| `device_flow_disabled` | The owner must enable Device Flow for the configured OAuth app. |
| OAuth redirect mismatch | Keep official callbacks and add the exact local callback used by the configured flow; never enable broad wildcards to hide a mismatch. |
| GitHub connected; no Copilot access | Check eligible plan, organization policies and application/API permissions. Login alone is insufficient. |
| HTTP401 | Check the current installation's key/session, revocation and database. |
| HTTP403 | Check permissions and provider eligibility. |
| HTTP429 | Respect the service's retry/backoff guidance; do not bypass quotas. |
| HTTP503 / empty models | Integration may be unavailable or unconfigured. Do not invent a model list or fake a successful response. |
| PDF decryption fails | Check Ghostscript installation, backend requirements and the document/password. |

Never include credentials, device codes or private documents when reporting an issue.

