import * as lark from "@larksuiteoapi/node-sdk";
import { FEISHU_APP_ID, FEISHU_APP_SECRET, FEISHU_ALLOWED_USERS } from "../config.js";
import { runAgent, resetSession, isSessionBusy, getSessionInfo } from "../agent.js";

function sessionKey(chatId: string): string {
  return `feishu:${chatId}`;
}

function isAllowed(openId: string): boolean {
  if (FEISHU_ALLOWED_USERS.length === 0) return true;
  return FEISHU_ALLOWED_USERS.includes(openId);
}

async function sendText(client: lark.Client, chatId: string, text: string) {
  await client.im.message.create({
    data: {
      receive_id: chatId,
      msg_type: "text",
      content: JSON.stringify({ text }),
    },
    params: { receive_id_type: "chat_id" },
  });
}

async function sendLong(client: lark.Client, chatId: string, text: string) {
  if (text.length <= 4000) {
    await sendText(client, chatId, text);
    return;
  }
  // 长消息用卡片，支持 Markdown 渲染
  const card = {
    config: { wide_screen_mode: true },
    header: { title: { tag: "plain_text", content: "Result" } },
    elements: [{ tag: "markdown", content: text.slice(0, 30000) }],
  };
  await client.im.message.create({
    data: {
      receive_id: chatId,
      msg_type: "interactive",
      content: JSON.stringify(card),
    },
    params: { receive_id_type: "chat_id" },
  });
}

// 处理命令，返回 true 表示已处理
async function handleCommand(
  client: lark.Client,
  chatId: string,
  text: string
): Promise<boolean> {
  if (text === "/reset") {
    resetSession(sessionKey(chatId));
    await sendText(client, chatId, "Session cleared.");
    return true;
  }
  if (text === "/status") {
    await sendText(client, chatId, getSessionInfo(sessionKey(chatId)));
    return true;
  }
  return false;
}

export function start() {
  const client = new lark.Client({
    appId: FEISHU_APP_ID,
    appSecret: FEISHU_APP_SECRET,
  });

  const dispatcher = new lark.EventDispatcher({});

  dispatcher.register({
    "im.message.receive_v1": async (data: any) => {
      const msg = data.message;
      if (!msg || msg.message_type !== "text") return;

      const chatId: string = msg.chat_id;
      const openId: string = data.sender?.sender_id?.open_id || "";

      if (!isAllowed(openId)) return;

      let text: string;
      try {
        text = JSON.parse(msg.content).text || "";
      } catch {
        return;
      }

      // 剥离 @提及 前缀
      text = text.replace(/^@\S+\s*/, "").trim();
      if (!text) return;

      console.log(`[feishu] ${openId}: ${text}`);

      // 命令处理
      if (await handleCommand(client, chatId, text)) return;

      const key = sessionKey(chatId);
      if (isSessionBusy(key)) {
        await sendText(client, chatId, "⏳ Still working on the previous task...");
        return;
      }

      // fire and forget — 必须立即返回，飞书事件 3 秒超时
      (async () => {
        await sendText(client, chatId, "Thinking...");
        const result = await runAgent(key, text);
        await sendLong(client, chatId, result);
      })();
    },
  });

  const wsClient = new lark.WSClient({
    appId: FEISHU_APP_ID,
    appSecret: FEISHU_APP_SECRET,
  });

  wsClient.start({ eventDispatcher: dispatcher });
  console.log("[feishu] WSClient started.");
}
