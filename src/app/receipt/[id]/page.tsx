"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import QRCode from "react-qr-code";

function ReceiptInner() {
  const params = useParams();
  const id = params.id as string;
  const { user } = useAuth();
  const [item, setItem] = useState<any>(null);

  useEffect(() => {
    if (user) api(`/api/items/${id}/receipt`).then((d) => setItem(d.item)).catch(() => {});
  }, [user, id]);

  if (!item) return <div className="p-6">Завантаження...</div>;

  const deadline = item.collection.pickupDeadline ? new Date(item.collection.pickupDeadline) : null;

  return (
    <div className="p-4 max-w-md mx-auto space-y-4">
      <h1 className="text-xl font-bold text-center">Цифровий чек</h1>
      <div className="border-2 border-green-600 rounded p-4 space-y-2 text-center">
        <div className="text-lg font-bold">Замовлення №{item.collection.number}</div>
        <div className="font-mono">Позиція #{item.itemCode}</div>
        <div className="text-sm">{item.title || item.temuUrl}</div>
        <div className="text-sm">Сума: {item.finalTotal} грн</div>
        <div className="text-green-600 font-bold text-lg">ОПЛАЧЕНО</div>
        {item.pickupCode && (
          <div className="flex justify-center">
            <QRCode value={item.pickupCode} size={160} />
          </div>
        )}
        <div className="font-mono text-2xl tracking-widest">{item.pickupCode}</div>
      </div>
      {item.collection.pickupLocation && (
        <div className="text-sm">Місце видачі: {item.collection.pickupLocation}</div>
      )}
      {item.collection.pickupDatetime && (
        <div className="text-sm">Дата/час: {new Date(item.collection.pickupDatetime).toLocaleString()}</div>
      )}
      {deadline && (
        <div className="text-sm text-orange-600">
          Дедлайн видачі: {deadline.toLocaleString()} (основний час + 2 пільгових дні)
        </div>
      )}
      <div className="text-xs text-red-500">
        Після спливу терміну незабрані товари переходять у власність організатора без повернення коштів.
      </div>
    </div>
  );
}

export default function Receipt() {
  return (
    <Suspense fallback={<div className="p-6">Завантаження...</div>}>
      <ReceiptInner />
    </Suspense>
  );
}