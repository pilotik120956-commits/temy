import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const items = await prisma.item.findMany({
    where: { userId: user.id },
    include: { collection: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ items });
}