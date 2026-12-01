import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, isAdmin } from "@/lib/api-auth";
import { notifyCollection } from "@/lib/notify";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(req);
  if (!user || !isAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  const { location, datetime } = await req.json();
  const graceSetting = await prisma.setting.findUnique({ where: { key: "storage_grace_days" } });
  const grace = Number(graceSetting?.value || 2);
  const pickup = new Date(datetime);
  const deadline = new Date(pickup.getTime() + grace * 24 * 60 * 60 * 1000);

  // generate pickup codes for items
  const items = await prisma.item.findMany({ where: { collectionId: id, status: "ACTIVE" } });
  for (const it of items) {
    if (!it.pickupCode) {
      const code = Math.random().toString(36).substring(2, 10).toUpperCase();
      await prisma.item.update({ where: { id: it.id }, data: { pickupCode: code } });
    }
  }

  const updated = await prisma.collection.update({
    where: { id },
    data: { status: "READY_PICKUP", pickupLocation: location, pickupDatetime: pickup, pickupDeadline: deadline },
  });
  await notifyCollection(id, `🎉 Замовлення №${updated.number} готове до видачі!\nМісце: ${location}\nЧас: ${pickup.toLocaleString()}\nДедлайн: ${deadline.toLocaleString()}`);
  return NextResponse.json({ collection: updated });
}