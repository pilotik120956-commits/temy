import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const collection = await prisma.collection.findFirst({
    where: { status: { in: ["COLLECTING", "AWAITING_PAYMENT"] } },
    orderBy: { createdAt: "desc" },
    include: { items: { include: { user: true } }, organizer: true },
  });
  if (!collection) return NextResponse.json({ collection: null });
  return NextResponse.json({ collection });
}