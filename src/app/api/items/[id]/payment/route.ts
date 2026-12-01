import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/api-auth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const item = await prisma.item.findUnique({ where: { id } });
  if (!item || item.userId !== user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const body = await req.json();
  const { proofUrl, note } = body;
  const payment = await prisma.payment.create({
    data: { itemId: id, userId: user.id, amount: item.finalTotal, proofUrl: proofUrl || null, note: note || null, status: "PENDING" },
  });
  await prisma.item.update({ where: { id }, data: { paymentStatus: "PENDING" } });
  return NextResponse.json({ payment });
}