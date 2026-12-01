import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, isAdmin } from "@/lib/api-auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(req);
  if (!user || !isAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const { action } = await req.json();
  const payment = await prisma.payment.findUnique({ where: { id } });
  if (!payment) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (action === "confirm") {
    await prisma.payment.update({ where: { id }, data: { status: "CONFIRMED", reviewedBy: user.id, reviewedAt: new Date() } });
    await prisma.item.update({ where: { id: payment.itemId }, data: { paymentStatus: "PAID", paidAt: new Date() } });
  } else if (action === "reject") {
    await prisma.payment.update({ where: { id }, data: { status: "REJECTED", reviewedBy: user.id, reviewedAt: new Date() } });
    await prisma.item.update({ where: { id: payment.itemId }, data: { paymentStatus: "REJECTED" } });
  }
  return NextResponse.json({ ok: true });
}