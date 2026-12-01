import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateInitData } from "@/lib/telegram-auth";

export async function POST(req: NextRequest) {
  const { initData } = await req.json();
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return NextResponse.json({ error: "Bot token not configured" }, { status: 500 });

  const tgUser = validateInitData(initData, botToken);
  if (!tgUser) return NextResponse.json({ error: "Invalid initData" }, { status: 401 });

  const adminIds = (process.env.ADMIN_TELEGRAM_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);

  const user = await prisma.user.upsert({
    where: { telegramId: BigInt(tgUser.id) },
    update: {
      username: tgUser.username ?? null,
      firstName: tgUser.first_name ?? null,
      lastName: tgUser.last_name ?? null,
    },
    create: {
      telegramId: BigInt(tgUser.id),
      username: tgUser.username ?? null,
      firstName: tgUser.first_name ?? null,
      lastName: tgUser.last_name ?? null,
      role: adminIds.includes(String(tgUser.id)) ? "ADMIN" : "CLIENT",
    },
  });

  // ensure role stays admin if listed
  if (adminIds.includes(String(tgUser.id)) && user.role !== "ADMIN") {
    await prisma.user.update({ where: { id: user.id }, data: { role: "ADMIN" } });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      telegramId: user.telegramId.toString(),
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      locationId: user.locationId,
      regionConfirmedAt: user.regionConfirmedAt,
    },
  });
}