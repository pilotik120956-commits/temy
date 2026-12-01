import { prisma } from "./prisma";

export async function sendTelegramMessage(chatId: string | number, text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
    });
  } catch (e) {
    console.error("notify error", e);
  }
}

export async function notifyCollection(collectionId: string, text: string) {
  const items = await prisma.item.findMany({ where: { collectionId }, include: { user: true } });
  const seen = new Set<string>();
  for (const it of items) {
    const tgId = it.user.telegramId.toString();
    if (seen.has(tgId)) continue;
    seen.add(tgId);
    await sendTelegramMessage(tgId, text);
  }
}