
import { webhookCallback } from "grammy";
import { bot } from "../../../lib/telegram-bot";

export const runtime = "nodejs";
export const maxDuration = 60;

const handleUpdate = webhookCallback(
  bot,
  "std/http",
  {
    timeoutMilliseconds: 50000,
  }
);

export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

  const received = req.headers.get(
    "X-Telegram-Bot-Api-Secret-Token"
  );

  if (!secret || received !== secret) {
    return new Response("Unauthorized", {
      status: 401,
    });
  }

  return handleUpdate(req);
}
