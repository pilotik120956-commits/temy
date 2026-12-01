import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, isAdmin } from "@/lib/api-auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = await prisma.item.findUnique({ where: { id }, include: { collection: true, user: true, payments: true } });
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ item });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(req);
  if (!user || !isAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const body = await req.json();
  const { temuUrl, title, sizeColor, price } = body;
  const item = await prisma.item.findUnique({ where: { id } });
  if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const newPrice = price != null ? Number(price) : item.price;
  const baseTotal = newPrice * item.quantity;
  const commission = Math.round(baseTotal * 0.10 * 100) / 100;
  const finalTotal = Math.round((baseTotal + commission) * 100) / 100;

  const updated = await prisma.item.update({
    where: { id },
    data: {
      temuUrl: temuUrl ?? item.temuUrl,
      title: title ?? item.title,
      sizeColor: sizeColor ?? item.sizeColor,
      price: newPrice,
      baseTotal,
      commission,
      finalTotal,
    },
  });
  return NextResponse.json({ item: updated });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(req);
  if (!user || !isAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  await prisma.item.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}