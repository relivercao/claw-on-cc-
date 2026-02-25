import "dotenv/config";
import { BOT_TOKEN, FEISHU_APP_ID } from "./config.js";

console.log("ClaudeCodeClaw starting...");

if (BOT_TOKEN) {
  const telegram = await import("./adapters/telegram.js");
  telegram.start();
}

if (FEISHU_APP_ID) {
  const feishu = await import("./adapters/feishu.js");
  feishu.start();
}

if (!BOT_TOKEN && !FEISHU_APP_ID) {
  console.error("No platform configured. Set BOT_TOKEN (Telegram) or FEISHU_APP_ID (Feishu) in .env");
  process.exit(1);
}
