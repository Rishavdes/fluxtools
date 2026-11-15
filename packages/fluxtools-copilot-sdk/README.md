# FluxTools Copilot SDK 🚀

The official Node.js SDK for **Copilot Bridge** by [FluxTools](https://fluxtools.app). 

This SDK allows you to route standard OpenAI API requests through your existing GitHub Copilot subscription, essentially turning your $10/month Copilot access into an unlimited (within fair use) **GPT-4o API**.

## 📖 Full Setup Guide
Need help setting up your local proxy server before using this SDK? 
👉 **Read our full step-by-step guide on how to configure your [Copilot Bridge API Key](https://fluxtools.app/blog/how-to-get-free-gpt4o-api-keys-2026-github-copilot)**.

## Installation

```bash
npm install fluxtools-copilot-sdk
```

## Quick Start (Drop-in OpenAI Replacement)

You do not need the official OpenAI SDK. The `FluxCopilot` wrapper behaves exactly like the standard OpenAI client, but natively handles the Copilot bridging for you.

```javascript
import { FluxCopilot } from 'fluxtools-copilot-sdk';

// 1. Initialize with your generated Copilot Bridge API Key
const client = new FluxCopilot('cpb_xxxx_your_generated_key');

// 2. Use it exactly as you would use the OpenAI API
const response = await client.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: 'Hello, world!' }]
});

console.log(response.choices[0].message.content);
```

## How to Generate Your Copilot Bridge API Key
1. Download or open the [FluxTools Dashboard](https://fluxtools.app/copilot-bridge).
2. Authenticate with your active GitHub Copilot account.
3. Click **"Generate API Key"** to receive your `cpb_xxxx` token.
4. Pass this token into the `FluxCopilot` client above.

## Why use Copilot Bridge?
* **Zero Additional Cost:** Stop paying per-token if you already pay for GitHub Copilot.
* **Drop-in Compatible:** Built to mirror the OpenAI SDK perfectly. No need to rewrite your application logic.
* **100% Private:** Operates strictly locally. Your prompts are never logged by our proxy.
