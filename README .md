<div align="center">

# ⚡ FluxTools

### Your browser. Your tools. Your creative workspace.

**Documents · Images · Developer utilities · Flux AI · Copilot Bridge**

A unified workspace for everyday tasks and developer workflows—bringing useful tools, projects and AI interfaces together.

[Website](https://fluxtools.app) &nbsp; • &nbsp; [Product Hunt](https://www.producthunt.com/products/fluxtools-freepdf-ai-copilot-api-bridge/launches/fluxtools-freepdf-ai-copilot-api-bridge) &nbsp; • &nbsp; [User guide](./USAGE.md)

**React + Vite** &nbsp; / &nbsp; **Python + FastAPI** &nbsp; / &nbsp; **Node.js**

</div>

![FluxTools homepage](./public/project-showcase/fluxtools-home.png)

> [!NOTE]
> **Self-hosting support is in development.** The official site is undergoing a hosting migration. The maintainer has reported a successful local signup/account-connection/key workflow and one external API-key completion test using the frontend proxy and both headers documented below. This is not a clean-install certification or verification of every model, OAuth path or feature. Screenshots show the original hosted product unless stated otherwise.

## Explore

[Features](#one-workspace-many-possibilities) · [Quick start](#quick-start) · [Local guest login](#local-guest-login-and-resume) · [Signup to API key](#from-signup-to-your-first-api-call) · [API test script](#test-your-api-key-recommended) · [API example](#make-your-first-api-call) · [Screenshots](#inside-fluxtools) · [Troubleshooting](#troubleshooting) · [Architecture](#project-structure)

---

## One workspace. Many possibilities.

**Less tab switching. More getting things done.**

| Workspace | Purpose |
| :--- | :--- |
| 📄 **Documents** | PDF and document-oriented utilities |
| 🎨 **Images & text** | Everyday formatting, conversion and editing interfaces |
| 🛠️ **Developer tools** | Code-oriented utilities and browser development workflows |
| ✨ **Flux AI** | Chat interface, conversation history and model selection |
| 📁 **Projects & artifacts** | Project/file workspace, artifact browsing and rendering |
| 🔑 **Copilot Bridge** | Account connection, bridge-key management and API integration |

Some tools operate in the browser. Others require local services, system dependencies or eligible provider accounts. Running the frontend alone does not enable every feature.

## Quick start

### 1 · Install prerequisites

- **Node.js and npm:** use a Node version supported by this project's Vite version.
- **Python:** use a version compatible with the backend requirements.
- **Linux or WSL recommended:** the original backend includes POSIX/PTY code. Native Windows backend support has not been established.
- Tool-specific software where required, such as **Ghostscript** for server-assisted PDF decryption.

Download or clone the reviewed project source and open a terminal in its root—the folder containing `package.json`, `README.md` and `start.mjs`.

### 2 · Install dependencies once

```bash
npm install
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r copilot-bridge/server/requirements.txt
```

On subsequent runs you do not need to reinstall unchanged dependencies. If dependency installation reports a Node/Python version conflict, resolve it before startup; the launcher is not an installer.

> Known packaging issues were encountered during the maintainer's laptop test: downloaded native dependencies needed a clean installation/rebuild, SQLAlchemy async support needed `greenlet`, and Passlib 1.7.4 with bcrypt 5 failed password hashing. The local test used bcrypt 4.0.1 as a compatibility workaround. These findings have not yet been incorporated into a fully tested cross-platform installer. Do not copy another machine's `node_modules` or Python virtual environment.

### 3 · Configure your installation

Use the reviewed `copilot-bridge/.env.example` as a starting point and create your private **`copilot-bridge/.env`**. The original template may not list every integration.

Before launch, configure:

| Setting | Purpose |
| :--- | :--- |
| `JWT_SECRET` | A unique persistent secret for this installation's sessions |
| `ENCRYPTION_KEY` | A valid persistent Fernet key for encrypting credentials |
| `DATABASE_URL` | Your local database location; do not reuse someone else's production database |
| Provider settings | Your authorized GitHub/Google/provider configuration for features you enable |

You can generate a JWT secret with Python's `secrets` module and a Fernet key with `cryptography.fernet.Fernet.generate_key()`. Save generated values privately in your local environment, not in source code or a Git commit. Keep the encryption key with a secure database backup; changing it prevents previously encrypted credentials from being decrypted.

**Do not use the project owner's production secrets, account tokens or user database.** Do not put secrets in `VITE_*` variables: frontend build settings are public.

The launcher checks for required JWT/encryption settings during Python startup. Other integrations may need additional configuration. Neither starting a process nor passing preflight proves provider access.

### 4 · Start the local services with one command

```bash
node start.mjs
```

The launcher starts:

| Service | Address / port |
| :--- | :--- |
| Frontend | **http://localhost:5174** |
| Python backend | Port **8000** |
| Node utility server | Port **5000** |

The frontend retains the original `/api` and `/v1` proxies to **http://127.0.0.1:8000**. The API smoke test below uses **http://127.0.0.1:5174** to match the maintainer's verified browser-proxy request. Use one consistent browser hostname for login and account connection; `localhost` and `127.0.0.1` have separate browser storage/origins.

Open the frontend after Vite reports that it is ready. Press **Ctrl+C** in the launcher terminal to stop the services it started. If a managed service exits, the launcher stops the others instead of leaving a partially started stack.

The frontend is bound to loopback by this command; the original backend servers retain their existing bind behavior. Do not expose development services, execution features or administrative routes to the public internet without review.

<details>
<summary><strong>Optional LiteLLM service and launcher options</strong></summary>

For workflows that require LiteLLM, install its proxy dependencies in your selected Python environment and configure `litellm_config.yaml` with your own authorized providers. Then run:

```bash
node start.mjs --with-litellm
```

This adds LiteLLM on port **4000**. The CLI executable must exist beside the selected Python executable. If it is missing, install the LiteLLM proxy dependencies in that same virtual environment. LiteLLM is optional for the inspected direct GitHub/Copilot completion path, but `/v1/models` currently depends on it. Starting an unconfigured LiteLLM service does not create a working provider connection.

Check prerequisites and requested loopback port availability without starting services:

```bash
node start.mjs --check
node start.mjs --with-litellm --check
node start.mjs --help
```

Preflight checks selected files, Python imports and port availability—not full Node engine compatibility, all source files/provider settings or successful service startup.

The launcher prefers root/backend `.venv` or `venv` environments. You can choose another interpreter using `FLUXTOOLS_PYTHON`:

```bash
FLUXTOOLS_PYTHON=/path/to/python node start.mjs
```

For local launch it defaults `FRONTEND_URL` to `http://localhost:5174` and `LITELLM_URL` to `http://127.0.0.1:4000`, unless already set in the shell. It loads local private environment settings without writing them back to disk. Explicit shell settings take precedence. Existing production deployment commands/routes are not replaced.

Launcher process startup, Ctrl+C cleanup and port-conflict rejection were tested with isolated fixture processes. The maintainer subsequently started the original services on a laptop after local repairs and reported one successful API completion. This does not establish a reproducible clean installation.

</details>

> [!TIP]
> **Port occupied?** The launcher stops and tells you which service/port needs attention. It will not kill another application or silently change an OAuth origin. See [port-conflict instructions](./LOCALHOST-AND-GITHUB.md#ports).

## Local guest login and resume

> [!IMPORTANT]
> This optional feature requires the local guest patch installed in your working source. It is not enabled by plain `node start.mjs`, and it must not be enabled on the official/public deployment. The patch archive on Drive is an installer, not proof that the original Drive source tree already contains every patch. Apply the guest patch and the SDK URL correction before using the guest sandbox.

### Start with guest access enabled

Stop the running launcher with **Ctrl+C**, then run from the **project root**:

```bash
FLUXTOOLS_LOCAL_GUEST=1 node start.mjs
```

If your local setup uses the private `.local-test/environment.sh` file created during laptop setup, load it first so the same test database and encryption keys are used:

```bash
source .local-test/environment.sh
FLUXTOOLS_LOCAL_GUEST=1 node start.mjs
```

The multi-service launcher is **`start.mjs`**, not `main.js`. Setting the flag in another terminal does not change an already-running backend; restart the launcher after changing it.

Open **http://127.0.0.1:5174/copilot-bridge/auth**, then:

1. Sign out if you are signed into a different account.
2. Click **Continue / resume local guest**.
3. On first use a separate non-admin guest account is created. Later clicks resume that same browser-held identity against the same local database.
4. Connect **your own eligible GitHub/provider account** before generating/testing guest API keys. Guest mode does not provide a shared subscription or bypass provider authorization.
5. To obtain a recovery file, sign out and select **Export private recovery** on the auth screen. Store the file privately; it grants guest-account access.

Guest mode does not transfer keys from an existing normal account. Those keys remain with their original account.

### Remember guest mode for this private laptop setup

For a setup that already has `.local-test/environment.sh`, add this line **once** to that private file:

```bash
export FLUXTOOLS_LOCAL_GUEST=1
```

Then each future launch can use:

```bash
source .local-test/environment.sh && node start.mjs
```

This remembers the setting in your private environment file, not in the public application defaults. Do not put this setting in the official production environment or commit private environment/recovery files. A separate terminal still needs to source the file. If using a different private environment-management method, export the same flag there instead.

To explicitly launch with guest access disabled after loading your usual private configuration:

```bash
FLUXTOOLS_LOCAL_GUEST=0 node start.mjs
```

### Keep your guest identity and keys

- Use the same browser profile and exact origin each time. `localhost:5174` and `127.0.0.1:5174` have separate browser storage.
- Logout retains the local guest recovery credential and account-scoped saved key/history entries in the patched auth flow; active session and unscoped provider credentials are still cleared.
- Keep the local database and persistent encryption/JWT settings. Browser recovery cannot recreate a deleted database or decrypt provider tokens after an encryption-key change.
- Export recovery **before** clearing browser data. Import into a browser profile without another saved guest identity, then click resume against the same database. Do not share the file or upload it to GitHub.
- Local storage is readable by scripts on that origin. Use a trusted personal browser profile; this is not a production passkey solution or secure shared-computer login.
- A recovery file restores access to an existing account; it is not a complete database backup or a backup of every browser-saved API-key copy.

### Guest troubleshooting

| Message / symptom | Action |
| :--- | :--- |
| `Local guest login is disabled` | Stop the current launcher and restart with `FLUXTOOLS_LOCAL_GUEST=1 node start.mjs` using your existing private configuration. Do not recreate the guest or delete browser storage. |
| Guest account not found in this database | Check that the same local database configuration was loaded. Resume intentionally does not silently create a replacement account. |
| Loopback frontend required | Use the local frontend on port 5174, not a hosted site or LAN address. Do not weaken the guard to enable public guest access. |
| SDK `Failed to construct 'URL': Invalid URL` | Apply the SDK URL hotfix. Browser fetch can use relative `/api`, but the SDK needs an absolute base such as `${window.location.origin}/v1`. Do not remove its base URL and accidentally use a different provider's default. |

Guest backend create/resume and guard behavior were tested in an isolated database, with Python/JSX and installer checks. Full original-app guest recovery, provider authorization and inference still require local acceptance testing. A working normal-account API test does not by itself certify guest mode.

---

## From signup to your first API call

> [!IMPORTANT]
> Use your own authorized provider account. GitHub login, Copilot eligibility, model access and successful inference are separate checks. A successful signup or generated bridge key alone does not prove provider access.

### 1 · Open Copilot Bridge

Choose **Copilot API** in the navigation or open:

```text
http://127.0.0.1:5174/copilot-bridge/auth
```

### 2 · Create your local account

1. Choose **Sign up**.
2. Enter your email, username and a new password meeting the form requirements.
3. Submit and wait for the dashboard.
4. For future sign-ins, use the **username** and password for this installation.

Do not enter your GitHub password into FluxTools. Social sign-in buttons need their own OAuth setup; they are separate from local username/password signup.

### 3 · Connect your GitHub account

1. Choose **Auto-Connect via GitHub** or the account-connection action.
2. Keep FluxTools open and open the GitHub verification link shown.
3. Enter the temporary device code **on GitHub**.
4. Check the requesting application and permissions before approving.
5. Return to FluxTools and wait for verification.

**Device Flow** does not require a localhost callback URL or distribution of an owner's client secret. **Browser social login** does require registered callback configuration. Do not confuse these flows.

The original device integration contains an editor-specific application identifier. An owned replacement application's Copilot compatibility must be verified explicitly; this project does not endorse unauthorized reuse of another application's identity. Account approval is not a guarantee of plan/API eligibility.

### 4 · Create your bridge API key

Once the installation verifies a usable connected account:

1. Open the dashboard's **API Keys** section.
2. Choose the create/generate-key action.
3. Give it a name, such as `local-development`.
4. Copy it and store it privately.

A FluxTools bridge key uses the **`cpb_`** prefix. It is not a GitHub PAT, an OAuth client secret, or a subscription. It authenticates to the installation that created it. A key from another deployment or a different local database is not automatically valid here. Copy only the raw key, without quotes or a `Bearer ` prefix when using the test script. Revoke exposed or unused keys.

### 5 · Select an accessible model

Use an exact provider-supported chat model ID or a configured alias you are authorized to use. Display names in screenshots are not proof of access. The included test defaults to the sandbox handler's `gpt-4` request alias; that alias is not a guarantee of the actual served model. In the maintainer's successful test, the response reported `gpt-4o-2024-11-20`.

Do not require model listing as the first authentication test: the current `/v1/models` implementation can fail when LiteLLM is not running even if a direct GitHub/Copilot completion works.

## Test your API key (recommended)

The repository includes **[test_fluxtools_api_sandbox.py](./test_fluxtools_api_sandbox.py)**, a Python-standard-library smoke test. It does not require installing an SDK, does not save your key, and disables automatic redirects to avoid forwarding credentials to another destination.

Keep FluxTools running. Open a **second terminal at the project root** and run:

```bash
python3 test_fluxtools_api_sandbox.py
```

If you downloaded the script separately to Downloads, run:

```bash
python3 ~/Downloads/test_fluxtools_api_sandbox.py
```

| Prompt | What to enter |
| :--- | :--- |
| API base URL | Press Enter for `http://127.0.0.1:5174`. Enter the server root here, not `/v1/chat/completions`. A trailing `/v1` is also normalized by this script. |
| API key | Paste your private raw `cpb_…` key at the hidden prompt. No characters appearing is normal. |
| Exact model ID | Press Enter for the sandbox's `gpt-4` alias, or enter an accessible exact model ID. |
| Send request? | Type `y` to authorize one small inference request; it may consume provider quota. |

The script sends **POST `/v1/chat/completions`** through the frontend proxy and includes both headers used by the successful browser request:

```text
Authorization: Bearer <YOUR_FLUXTOOLS_BRIDGE_KEY>
x-github-token: <YOUR_FLUXTOOLS_BRIDGE_KEY>
Content-Type: application/json
```

**Both credential fields above contain the same FluxTools `cpb_` key—not a GitHub PAT.** This is a compatibility recipe matching the verified sandbox request, not a claim that both headers are intrinsically required by a standard OpenAI API. Do not send these headers to an unrelated provider. An earlier direct-port, Authorization-only test returned 401; the independent effects of the port, headers and entered credential have not been isolated.

### Observed successful result

The maintainer ran this script locally and reported:

```text
PASS: Received nonempty assistant content.
Requested model: gpt-4
Reported model: gpt-4o-2024-11-20
Reply: FluxTools API works
Usage: 391 prompt tokens + 4 completion tokens = 395 total tokens
```

This confirms one successful external API-key completion response in that setup. It does not verify all models, independent provider provenance, model listing, every feature or a clean-machine installation. The reported model differs from the requested alias; do not market the alias as proof of a particular underlying model. Internal prompts can make input usage larger than the short test message.

### Keep your key safe

- Never paste keys into chat, issue reports, screenshots, source code or public frontend bundles.
- Revoke any key that has been exposed and generate a replacement.
- Keep keys server-side for deployed integrations. The browser sandbox is a local/account-owned testing convenience, not a safe way to distribute a shared key.
- Use HTTPS for a hosted API. The script permits plain HTTP only for loopback addresses.
- A cloud-hosted client cannot access your laptop using its own `localhost`. Containers also have their own loopback interface.

## Make your first API call

### Python SDK example

For clients that prefer the OpenAI Python SDK, install it in your client environment:

```bash
python -m pip install openai
```

This example follows the working sandbox's URL/header pattern. The standard-library script above is the tested client; this SDK example is an equivalent integration recipe, not a separately recorded test.

```python
from getpass import getpass
from openai import OpenAI

key = getpass("FluxTools bridge key: ").strip()
client = OpenAI(
    api_key=key,
    base_url="http://127.0.0.1:5174/v1",
    default_headers={"x-github-token": key},
)

response = client.chat.completions.create(
    model="gpt-4",  # Sandbox alias; use an accessible exact ID if needed.
    messages=[{"role": "user", "content": "Reply with: FluxTools API works"}],
    max_tokens=64,
    stream=False,
)
print("Reported model:", response.model)
print(response.choices[0].message.content)
```

This intentionally does not call `client.models.list()` first. Model discovery currently has a separate LiteLLM dependency and is not a reliable gate for the working direct completion path.

### Connect another client

For a client supporting a custom OpenAI-compatible provider:

| Field | Value |
| :--- | :--- |
| Base URL | `http://127.0.0.1:5174/v1` while the local frontend proxy is running |
| API key | Your private `cpb_…` key from this installation |
| Additional header | `x-github-token` with the same `cpb_…` key, matching the verified sandbox recipe |
| Model | An accessible chat model ID or configured alias; check the response's reported model |

The SDK base URL includes `/v1`; the test script asks for the server root and appends its own endpoint. Do not append `/v1` twice. OAuth redirect/callback URLs are account-connection settings, not chat-completion URLs. Do not change callbacks to troubleshoot a request that already reaches the API and returns 401.

Basic chat is the intended interface; compatibility with every OpenAI endpoint, IDE or plugin is not guaranteed. Clients without custom-header support need separate validation. Backend port 8000 exists, but the recorded passing recipe uses the frontend proxy on 5174; do not assume direct-port equivalence has been tested.

**[Read the detailed user guide →](./USAGE.md)** for broader workflows. Where older model-discovery or Authorization-only examples differ, use the verified recipe in this README first; those other examples have not been revalidated.

---

## Inside FluxTools

### Copilot Bridge dashboard

![Original Copilot Bridge dashboard](./public/project-showcase/copilot-dashboard.png)

### Flux AI workspace

![Original Flux AI workspace](./public/project-showcase/flux-ai-workspace.png)

These owner-supplied screenshots show the original hosted product. Historical model/plan/marketing text does not guarantee unrestricted access, zero cost or particular privacy properties.

## Troubleshooting

| Problem | Next step |
| :--- | :--- |
| Local guest login is disabled | Restart the existing backend with `FLUXTOOLS_LOCAL_GUEST=1 node start.mjs` after loading your private configuration. See [guest startup](#local-guest-login-and-resume). |
| Missing npm dependencies | Run `npm install` with a Node version supported by the project. |
| Missing Python imports | Activate the correct environment and install backend requirements. |
| JWT/encryption settings missing | Configure your private local environment with unique persistent keys. |
| Port 5174, 8000 or 5000 occupied | Follow the launcher's process-identification instructions; stop only a known process. |
| Frontend works but API fails | Check backend logs and required provider settings. Do not post sensitive logs publicly. |
| HTTP 401 | Confirm a raw active key from the same installation/database. Start with the verified proxy URL and both headers above; do not paste credentials into logs or chat. |
| `/v1/models` HTTP 500 with connection failure to port 4000 | Current model listing depends on LiteLLM. Use the direct completion test for a configured GitHub account; configure LiteLLM only for workflows requiring it. Do not fabricate an available model list. |
| Connection refused | Keep the launcher running; verify the URL and listening service. |
| HTTP 404 | Check the endpoint path and source completeness; do not add `/v1` twice. Frontend root 404 can mean missing root `index.html`. |
| HTTP 429 | Inspect provider/key quotas and rate limits. It does not by itself prove an invalid key. |
| HTTP 200 but empty content | Inference output is not confirmed; inspect a redacted response and provider logs. |
| Requested and reported models differ | An alias or fallback may be involved. Record the reported model; do not promise the requested model was served. |
| Device code expires | Start a new connection; never share temporary codes. |
| `device_flow_disabled` | The configured app's owner must enable Device Flow. |
| Callback mismatch | Register the exact local callback while retaining official callback entries. |
| GitHub approval succeeds but inference fails | Check Copilot eligibility, application permissions, model support and provider responses. |
| PDF decryption fails | Check Ghostscript installation, document validity and password. |

More guidance: [Local configuration](./LOCALHOST-AND-GITHUB.md) · [Detailed usage](./USAGE.md).

## Project structure

```text
README.md                       Project overview — repository root
start.mjs                       Local multi-service launcher
test_fluxtools_api_sandbox.py    Interactive API-key completion smoke test
USAGE.md                        Detailed user walkthrough and API examples
src/                            Original frontend, components and tools
public/project-showcase/         README screenshots
copilot-bridge/server/           Original Python backend
server/                         Original Node utility server
packages/fluxtools-copilot-sdk/
vite.config.js                  Original proxies + strict-port guidance
```

The original application structure and production routes are preserved. The launcher and API test script are additive; existing commands remain available. Local guest support is an optional patch until its source changes are integrated into the release copy.

## Development

```bash
node start.mjs                    # Local frontend + Python backend + Node utility server
FLUXTOOLS_LOCAL_GUEST=1 node start.mjs # Opt-in local guest access (patched source required)
node start.mjs --with-litellm      # Also start configured LiteLLM
python3 test_fluxtools_api_sandbox.py # API-key completion test; services must already run
npm run dev                       # Frontend only
npm run build                     # Sitemap generation + frontend build
npm run lint                      # ESLint
npm run preview                   # Frontend build preview; backend remains separate
```

## Responsible use

Keep API keys, OAuth secrets, private documents, guest recovery files and database backups out of public repositories. Use accounts/applications you are authorized to use and follow provider terms. Model access, quotas and pricing are provider-controlled; unlimited or universally free inference is not promised.

Self-hosting packaging and dependency-security findings remain unresolved. A passing completion smoke test is not a security audit or a public-release approval.

FluxTools is independent and is not an official GitHub, Microsoft, OpenAI, Anthropic or Google product. A project-wide open-source license has not been verified; public visibility does not itself grant unrestricted reuse.

---

<div align="center">

**Build useful things. Keep your workflow in one place.**

[FluxTools](https://fluxtools.app) &nbsp; • &nbsp; [Product Hunt](https://www.producthunt.com/products/fluxtools-freepdf-ai-copilot-api-bridge/launches/fluxtools-freepdf-ai-copilot-api-bridge)

</div>
