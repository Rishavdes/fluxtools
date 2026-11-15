import OpenAI from "openai";

/**
 * FluxCopilot is a drop-in replacement for the OpenAI client
 * that automatically routes requests through the FluxTools Copilot Bridge.
 */
export class FluxCopilot extends OpenAI {
  /**
   * Initialize the FluxCopilot client.
   * 
   * @param {string} apiKey - Your generated cpb_... API key from the Copilot Bridge dashboard.
   * @param {Object} [options] - Additional OpenAI client options.
   */
  constructor(apiKey, options = {}) {
    if (!apiKey) {
      throw new Error("A FluxTools Copilot Bridge API key is required (e.g., 'cpb_...'). Generate one at https://fluxtools.app/copilot-bridge");
    }

    super({
      apiKey: apiKey,
      // Default to the production URL, but allow overriding for local development
      baseURL: options.baseURL || "https://api.fluxtools.app/v1",
      dangerouslyAllowBrowser: true,
      ...options
    });
  }
}

export default FluxCopilot;
