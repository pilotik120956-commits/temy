import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, isAdmin } from "@/lib/api-auth";

const NEXT: Record<string, string> = {
  COLLECTING: "AWAITING_PAYMENT",
  AWAITING_PAYMENT: "PURCHASED",
  PURCHASED: "IN_TRANSIT",
  IN_TRANSIT: "ARRIVED",
  ARRIVED: "READY_PICKUP",
};

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(req);
  if (!user || !isAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const collection = await prisma.collection.findUnique({ where: { id } });
  if (!collection) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const next = NEXT[collection.status];
  if (!next) return NextResponse.json({ error: "No next status" }, { status: 400 });
  const updated = await prisma.collection.update({ where: { id }, data: { status: next as any } });
  return NextResponse.json({ collection: updated });
}