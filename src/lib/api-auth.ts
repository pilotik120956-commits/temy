import { NextRequest } from "next/server";
import { prisma } from "./prisma";
import { validateInitData } from "./telegram-auth";

export async function getAuthUser(req: NextRequest) {
  const initData = req.headers.get("x-init-data") || "";
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return null;
  const tgUser = validateInitData(initData, botToken);
  if (!tgUser) return null;
  const user = await prisma.user.findUnique({ where: { telegramId: BigInt(tgUser.id) } });
  return user;
}

export function isAdmin(user: { role: string } | null) {
  return !!user && user.role === "ADMIN";
}