import { Telegraf } from "telegraf";
import { BOT_TOKEN, ALLOWED_USERS } from "../config.js";
import { runAgent, resetSession, isSessionBusy, getSessionInfo } from "../agent.js";

function sessionKey(chatId: number): string {
  return `tg:${chatId}`;
}

function isAllowed(userId: number): boolean {
  if (ALLOWED_USERS.length === 0) return true;
  return ALLOWED_USERS.includes(String(userId));
}

// 长消息分段发送（Telegram 限制 4096 字符）
async function sendLong(ctx: any, text: string) {
  const MAX = 4000;
  for (let i = 0; i < text.length; i += MAX) {
    await ctx.reply(text.slice(i, i + MAX));
  }
}

export function start() {
  const bot = new Telegraf(BOT_TOKEN);

  bot.command("start", (ctx) => {
    ctx.reply("Hello! I'm ClaudeCodeClaw 🤖\nSend me any coding task.\n\n/reset - Clear session\n/status - Session info");
  });

  bot.command("reset", (ctx) => {
    resetSession(sessionKey(ctx.chat.id));
    ctx.reply("Session cleared.");
  });

  bot.command("status", (ctx) => {
    ctx.reply(getSessionInfo(sessionKey(ctx.chat.id)));
  });

  bot.on("text", async (ctx) => {
    if (!isAllowed(ctx.from.id)) {
      return ctx.reply("Unauthorized.");
    }

    const key = sessionKey(ctx.chat.id);
    if (isSessionBusy(key)) {
      return ctx.reply("⏳ Still working on the previous task...");
    }

    const text = ctx.message.text;
    console.log(`[telegram] ${ctx.from.id}: ${text}`);

    // fire and forget
    (async () => {
      await ctx.reply("Thinking...");
      const result = await runAgent(key, text);
      await sendLong(ctx, result);
    })();
  });

  bot.launch({ dropPendingUpdates: true });
  console.log("[telegram] Bot started (long polling).");

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));
}
