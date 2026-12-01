import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, isAdmin } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user || !isAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const collection = await prisma.collection.findFirst({ where: { status: { in: ["COLLECTING", "AWAITING_PAYMENT"] } }, orderBy: { createdAt: "desc" }, include: { items: true } });
  const totalItems = collection?.items.length || 0;
  const commission = collection?.items.reduce((s, i) => s + i.commission, 0) || 0;
  const baseTotal = collection?.items.reduce((s, i) => s + i.baseTotal, 0) || 0;
  return NextResponse.json({ collection, totalItems, commission, baseTotal });
}