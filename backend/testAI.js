// Checks which AI provider works with the keys in .env:
//   node testAI.js
require("dotenv").config({ quiet: true });
const { askAI } = require("./src/services/ai.service");

(async () => {
    console.log("ANTHROPIC_API_KEY:", process.env.ANTHROPIC_API_KEY ? "set" : "not set",
        "| CLAUDE_MODEL:", process.env.CLAUDE_MODEL || "claude-opus-5-5 (default)");
    console.log("GEMINI_API_KEY:   ", process.env.GEMINI_API_KEY ? "set" : "not set");

    const started = Date.now();
    const result = await askAI({
        system: "You are a test. Reply in one short sentence.",
        question: "Say hello to the Smart ERP project.",
    });
    if (result) {
        console.log(`\nOK — answered by ${result.provider} in ${Date.now() - started} ms:\n${result.text}`);
    } else {
        console.log("\nNo AI provider worked (see errors above). The assistant will use built-in quick answers.");
    }
})();
