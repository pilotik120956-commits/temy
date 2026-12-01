import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, isAdmin } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user || !isAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { searchParams } = new URL(req.url);
  const collectionId = searchParams.get("collectionId");
  const payments = await prisma.payment.findMany({
    where: collectionId ? { item: { collectionId } } : {},
    include: { user: true, item: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ payments });
}