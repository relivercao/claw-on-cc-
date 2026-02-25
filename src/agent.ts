import { spawn, execSync } from "child_process";
import { AGENT_MODEL, AGENT_MAX_TURNS } from "./config.js";

interface Session {
  sessionId?: string;
  busy: boolean;
}

const sessions = new Map<string, Session>();

function getSession(key: string): Session {
  if (!sessions.has(key)) {
    sessions.set(key, { busy: false });
  }
  return sessions.get(key)!;
}

export function resetSession(key: string): void {
  sessions.delete(key);
}

export function isSessionBusy(key: string): boolean {
  return getSession(key).busy;
}

export function getSessionInfo(key: string): string {
  const session = getSession(key);
  return `Model: ${AGENT_MODEL}\nSession: ${session.sessionId || "new"}\nBusy: ${session.busy}`;
}

export async function runAgent(
  sessionKey: string,
  userMessage: string
): Promise<string> {
  const session = getSession(sessionKey);

  if (session.busy) {
    return "Agent is still working on the previous task. Please wait.";
  }

  session.busy = true;

  try {
    const args = ["--print", "--dangerously-skip-permissions", "--max-turns", String(AGENT_MAX_TURNS)];

    if (session.sessionId) {
      args.push("--resume", session.sessionId);
    }

    const env = { ...process.env, CLAUDECODE: "" };

    return await new Promise<string>((resolve, reject) => {
      const proc = spawn("claude", args, {
        cwd: process.cwd(),
        env,
        shell: true,
        stdio: ["pipe", "pipe", "pipe"],
      });

      let stdout = "";
      let stderr = "";

      proc.stdout.on("data", (data: Buffer) => {
        const chunk = data.toString();
        stdout += chunk;
        process.stdout.write(`[agent] ${chunk}`);
      });

      proc.stderr.on("data", (data: Buffer) => {
        stderr += data.toString();
      });

      proc.on("close", (code) => {
        if (code === 0) {
          resolve(stdout.trim() || "(No output)");
        } else {
          resolve(`Error (exit ${code}): ${stderr.trim() || stdout.trim()}`);
        }
      });

      proc.on("error", (err) => {
        reject(err);
      });

      // 通过 stdin 传入消息，避免 shell 转义问题
      proc.stdin.write(userMessage);
      proc.stdin.end();
    });
  } catch (e: any) {
    return `Error: ${e.message}`;
  } finally {
    session.busy = false;
  }
}
