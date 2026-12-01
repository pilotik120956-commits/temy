"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import Link from "next/link";

const statusLabel: Record<string, string> = {
  COLLECTING: "Збір коштів",
  AWAITING_PAYMENT: "Очікує оплати",
  PURCHASED: "Викуплено на Temu",
  IN_TRANSIT: "Вже їде",
  ARRIVED: "Вже прибув",
  READY_PICKUP: "Готовий до видачі",
  DELIVERED: "Видано",
  CANCELLED: "Анульовано",
  EXPIRED: "Анульовано (не забрано вчасно)",
};

export default function MyOrders() {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>([]);

  const refresh = async () => {
    const d = await api("/api/me/items");
    setItems(d.items);
  };

  useEffect(() => { if (user) refresh(); }, [user]);

  const pay = async (itemId: string) => {
    await api(`/api/items/${itemId}/payment`, { method: "POST", body: JSON.stringify({ note: "оплачено" }) });
    refresh();
  };

  return (
    <div className="p-4 space-y-3 max-w-md mx-auto">
      <header className="flex justify-between">
        <h1 className="text-xl font-bold">Мої замовлення</h1>
        <Link href="/" className="underline text-sm">Головна</Link>
      </header>
      {items.map((it) => (
        <div key={it.id} className="border rounded p-3 space-y-1">
          <div className="font-mono text-sm">Позиція #{it.itemCode}</div>
          <div className="text-sm">{it.title || it.temuUrl}</div>
          <div className="text-sm">Сума: {it.finalTotal} грн · {statusLabel[it.collection.status] || it.collection.status}</div>
          <div className="text-sm">Оплата: {it.paymentStatus}</div>
          {it.collection.status === "AWAITING_PAYMENT" && it.paymentStatus === "UNPAID" && (
            <button onClick={() => pay(it.id)} className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Я оплатив</button>
          )}
          {it.collection.status === "READY_PICKUP" && (
            <Link href={`/receipt/${it.id}`} className="inline-block bg-green-600 text-white px-3 py-1 rounded text-sm">Чек / QR</Link>
          )}
        </div>
      ))}
      {items.length === 0 && <div className="text-gray-500">Поки що порожньо</div>}
    </div>
  );
}