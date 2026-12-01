import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/api-auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const items = await prisma.item.findMany({ where: { collectionId: id }, include: { user: true }, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const collection = await prisma.collection.findUnique({ where: { id } });
  if (!collection || collection.status !== "COLLECTING") {
    return NextResponse.json({ error: "Collection not open" }, { status: 400 });
  }
  const body = await req.json();
  const { temuUrl, title, sizeColor, price, quantity } = body;
  if (!temuUrl || !price) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const q = Number(quantity) || 1;
  const p = Number(price);
  const baseTotal = p * q;
  const commissionRate = collection.commissionRate;
  const commission = Math.round(baseTotal * commissionRate * 100) / 100;
  const finalTotal = Math.round((baseTotal + commission) * 100) / 100;

  // item code
  const count = await prisma.item.count({ where: { collectionId: id } });
  const itemCode = `${collection.number}-${String(count + 1).padStart(2, "0")}`;

  const item = await prisma.item.create({
    data: {
      collectionId: id,
      userId: user.id,
      itemCode,
      temuUrl,
      title: title || null,
      sizeColor: sizeColor || null,
      price: p,
      quantity: q,
      baseTotal,
      commission,
      finalTotal,
    },
  });

  // update current amount
  const aggField = collection.thresholdBasis === "BASE" ? "baseTotal" : "finalTotal";
  const agg = await prisma.item.aggregate({ where: { collectionId: id, status: "ACTIVE" }, _sum: { [aggField]: true } });
  const newAmount = agg._sum[aggField] || 0;
  await prisma.collection.update({ where: { id }, data: { currentAmount: newAmount } });

  // check threshold
  if (newAmount >= collection.thresholdAmount && collection.status === "COLLECTING") {
    await prisma.collection.update({ where: { id }, data: { status: "AWAITING_PAYMENT", closedAt: new Date() } });
  }

  return NextResponse.json({ item });
}