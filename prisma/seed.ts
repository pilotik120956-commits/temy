import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL || "file:./dev.db" });
const prisma = new PrismaClient({ adapter });

async function main() {
  const locations = [
    { name: "Кагарлик", isServiceArea: true, sortOrder: 1 },
    { name: "Гребінки", isServiceArea: true, sortOrder: 2 },
    { name: "Маслівка", isServiceArea: true, sortOrder: 3 },
    { name: "Слобода", isServiceArea: true, sortOrder: 4 },
    { name: "Стави", isServiceArea: true, sortOrder: 5 },
    { name: "Кузьминці", isServiceArea: true, sortOrder: 6 },
    { name: "Інше (поза зоною обслуговування)", isServiceArea: false, sortOrder: 99 },
  ];
  for (const l of locations) {
    const exists = await prisma.location.findFirst({ where: { name: l.name } });
    if (!exists) await prisma.location.create({ data: l });
  }

  const settings: Record<string, string> = {
    threshold_amount: "400",
    threshold_basis: "BASE",
    commission_rate: "0.10",
    organizer_card_number: "4444 3333 2222 1111",
    organizer_card_holder: "Організатор",
    storage_grace_days: "2",
    service_city: "Кагарлик",
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({ where: { key }, update: {}, create: { key, value } });
  }

  console.log("Seed done");
}

main().then(() => prisma.$disconnect());