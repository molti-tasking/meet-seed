// Central place for model ids so a model upgrade is a one-line (or env) change.
// Override per deployment with ANTHROPIC_MODEL / ANTHROPIC_AGENT_MODEL /
// ANTHROPIC_LIVE_MODEL.
export const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-6";
export const AGENT_MODEL = process.env.ANTHROPIC_AGENT_MODEL || MODEL;
// Sorts new transcript lines into topics every few lines while people talk, so it
// has to be quick and cheap rather than thorough.
export const LIVE_MODEL = process.env.ANTHROPIC_LIVE_MODEL || "claude-haiku-5-5";
