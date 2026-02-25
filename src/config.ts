import "dotenv/config";

// Telegram
export const BOT_TOKEN = process.env.BOT_TOKEN || "";
export const ALLOWED_USERS = process.env.ALLOWED_USERS
  ? process.env.ALLOWED_USERS.split(",").map((s) => s.trim())
  : [];

// 飞书
export const FEISHU_APP_ID = process.env.FEISHU_APP_ID || "";
export const FEISHU_APP_SECRET = process.env.FEISHU_APP_SECRET || "";
export const FEISHU_ALLOWED_USERS = process.env.FEISHU_ALLOWED_USERS
  ? process.env.FEISHU_ALLOWED_USERS.split(",").map((s) => s.trim())
  : [];

// Agent
export const AGENT_MODEL = process.env.AGENT_MODEL || "claude-sonnet-4-20250514";
export const AGENT_MAX_TURNS = parseInt(process.env.AGENT_MAX_TURNS || "30", 10);
