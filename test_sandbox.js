const { FluxCopilot } = require("./packages/fluxtools-copilot-sdk/index.js");

async function run() {
    const client = new FluxCopilot("cpb_147af936", {
         baseURL: "http://localhost:8000/v1", // Using local bridge
         dangerouslyAllowBrowser: true
    });
    try {
        const response = await client.chat.completions.create({
            model: "gpt-4o",
            messages: [{ role: "user", content: "hi" }]
        });
        console.log(response.choices[0].message.content);
    } catch (e) {
        console.error(e);
    }
}
run();
