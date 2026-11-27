/**
 * AI provider chain for the student assistant:
 *   1. Claude  (if ANTHROPIC_API_KEY is set)
 *   2. Gemini  (if GEMINI_API_KEY is set)
 *   -> the caller falls back to rule-based answers if both fail.
 *
 * .env:
 *   ANTHROPIC_API_KEY=sk-ant-...        CLAUDE_MODEL=claude-opus-5-5   (optional override)
 *   GEMINI_API_KEY=AIza...              GEMINI_MODEL=gemini-3.6-flash  (optional override)
 */
const AnthropicModule = require("@anthropic-ai/sdk");
const { GoogleGenAI } = require("@google/genai");

const Anthropic = AnthropicModule.default || AnthropicModule;

const CLAUDE_MODEL = () => process.env.CLAUDE_MODEL || "claude-opus-5-5";
const GEMINI_MODEL = () => process.env.GEMINI_MODEL || "gemini-3.6-flash";
const TIMEOUT_MS = 30000;

// Models that accept server-side refusal fallbacks (re-run on another model if declined).
const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-opus-5", "claude-fable-5-2", "claude-fable-5-1", "claude-sonnet-5-5"]);

let claudeClient = null;
let geminiClient = null;

function getClaude() {
    if (!process.env.ANTHROPIC_API_KEY) return null;
    if (!claudeClient) claudeClient = new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 1 });
    return claudeClient;
}

function getGemini() {
    if (!process.env.GEMINI_API_KEY) return null;
    if (!geminiClient) geminiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    return geminiClient;
}

function isConfigured() {
    return Boolean(process.env.ANTHROPIC_API_KEY || process.env.GEMINI_API_KEY);
}

async function askClaude(system, question) {
    const client = getClaude();
    const model = CLAUDE_MODEL();

    const params = {
        model,
        max_tokens: 16000,
        // Short factual Q&A: low effort keeps answers fast for a chat UI.
        output_config: { effort: "low" },
        system,
        messages: [{ role: "user", content: question }],
    };
    if (FALLBACK_MODELS.has(model)) {
        params.betas = ["server-side-fallback-2026-07-01"];
        params.fallbacks = "default";
    }

    let response;
    try {
        response = await client.beta.messages.create(params);
    } catch (error) {
        // If an optional parameter isn't accepted (e.g. an older CLAUDE_MODEL), retry with the bare request.
        if (error instanceof Anthropic.BadRequestError && (params.fallbacks || params.output_config)) {
            const { betas, fallbacks, output_config, ...bare } = params; // eslint-disable-line no-unused-vars
            response = await client.beta.messages.create(bare);
        } else {
            throw error;
        }
    }

    if (response.stop_reason === "refusal") {
        throw new Error("Claude declined to answer");
    }
    const text = response.content
        .filter((block) => block.type === "text")
        .map((block) => block.text)
        .join("")
        .trim();
    if (!text) throw new Error("Claude returned an empty answer");
    return text;
}

async function askGemini(system, question) {
    const ai = getGemini();
    const response = await Promise.race([
        ai.models.generateContent({ model: GEMINI_MODEL(), contents: `${system}\n\n${question}` }),
        new Promise((_, reject) => setTimeout(() => reject(new Error(`timed out after ${TIMEOUT_MS}ms`)), TIMEOUT_MS)),
    ]);
    const text = (response.text || "").trim();
    if (!text) throw new Error("Gemini returned an empty answer");
    return text;
}

function describeError(error) {
    if (error instanceof Anthropic.AuthenticationError) return "invalid ANTHROPIC_API_KEY";
    if (error instanceof Anthropic.RateLimitError) return "rate limited";
    if (error instanceof Anthropic.APIError) return `HTTP ${error.status}: ${error.message.slice(0, 150)}`;
    if (/API key not valid|API_KEY_INVALID/i.test(error.message)) return "invalid GEMINI_API_KEY";
    return error.message.slice(0, 200);
}

/**
 * Returns { text, provider } from the first provider that answers, or null if none can.
 * Never throws — the caller decides what to do without an AI answer.
 */
async function askAI({ system, question }) {
    const providers = [
        { name: "claude", enabled: () => Boolean(getClaude()), ask: askClaude, model: CLAUDE_MODEL },
        { name: "gemini", enabled: () => Boolean(getGemini()), ask: askGemini, model: GEMINI_MODEL },
    ];

    for (const p of providers) {
        if (!p.enabled()) continue;
        try {
            return { text: await p.ask(system, question), provider: p.name };
        } catch (error) {
            console.error(`AI provider ${p.name} (${p.model()}) failed: ${describeError(error)}`);
        }
    }
    return null;
}

module.exports = { askAI, isConfigured };
