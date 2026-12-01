import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, isAdmin } from "@/lib/api-auth";

export async function POST(req: NextRequest) {
  const user = await getAuthUser(req);
  if (!user || !isAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const last = await prisma.collection.findFirst({ orderBy: { number: "desc" } });
  const number = (last?.number || 0) + 1;
  const thresholdSetting = await prisma.setting.findUnique({ where: { key: "threshold_amount" } });
  const basisSetting = await prisma.setting.findUnique({ where: { key: "threshold_basis" } });
  const commSetting = await prisma.setting.findUnique({ where: { key: "commission_rate" } });
  const collection = await prisma.collection.create({
    data: {
      number,
      thresholdAmount: Number(body.thresholdAmount ?? thresholdSetting?.value ?? 400),
      thresholdBasis: (body.thresholdBasis ?? basisSetting?.value ?? "BASE") as any,
      commissionRate: Number(body.commissionRate ?? commSetting?.value ?? 0.10),
      organizerId: user.id,
    },
  });
  return NextResponse.json({ collection });
}