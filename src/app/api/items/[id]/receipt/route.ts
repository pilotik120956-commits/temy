import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/api-auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const item = await prisma.item.findUnique({ where: { id }, include: { collection: true, user: true } });
  if (!item || item.userId !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (item.collection.status !== "READY_PICKUP" && item.collection.status !== "DELIVERED") {
    return NextResponse.json({ error: "Not ready" }, { status: 400 });
  }
  return NextResponse.json({ item });
}