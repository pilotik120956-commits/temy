"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import Link from "next/link";

export default function Admin() {
  const { user } = useAuth();
  const [tab, setTab] = useState("dashboard");
  const [dashboard, setDashboard] = useState<any>(null);
  const [collection, setCollection] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [lookupCode, setLookupCode] = useState("");
  const [lookupItem, setLookupItem] = useState<any>(null);
  const [settings, setSettings] = useState<any>({});

  const refresh = async () => {
    const d = await api("/api/admin/dashboard");
    setDashboard(d);
    const c = await api("/api/collections/current");
    setCollection(c.collection);
    const p = await api("/api/payments");
    setPayments(p.payments);
    const s = await api("/api/settings");
    setSettings(s.settings);
  };

  useEffect(() => { if (user?.role === "ADMIN") refresh(); }, [user]);

  if (user?.role !== "ADMIN") return <div className="p-6">Доступ заборонено</div>;

  const advance = async () => {
    if (!collection) return;
    await api(`/api/admin/collections/${collection.id}/advance`, { method: "POST" });
    refresh();
  };

  const pickup = async () => {
    const loc = prompt("Місце видачі в Кагарлику:");
    const dt = prompt("Дата та час (ISO, напр. 2026-12-05T15:00):");
    if (!loc || !dt || !collection) return;
    await api(`/api/admin/collections/${collection.id}/pickup-settings`, { method: "POST", body: JSON.stringify({ location: loc, datetime: dt }) });
    refresh();
  };

  const createCollection = async () => {
    await api("/api/admin/collections", { method: "POST" });
    refresh();
  };

  const lookup = async () => {
    const d = await api(`/api/admin/lookup?code=${encodeURIComponent(lookupCode)}`);
    setLookupItem(d.item);
  };

  const issue = async (id: string) => { await api(`/api/admin/items/${id}/issue`, { method: "POST" }); setLookupItem(null); refresh(); };
  const writeoff = async (id: string) => { await api(`/api/admin/items/${id}/writeoff`, { method: "POST" }); refresh(); };

  const confirmPay = async (id: string) => { await api(`/api/payments/${id}`, { method: "PATCH", body: JSON.stringify({ action: "confirm" }) }); refresh(); };
  const rejectPay = async (id: string) => { await api(`/api/payments/${id}`, { method: "PATCH", body: JSON.stringify({ action: "reject" }) }); refresh(); };

  const saveSettings = async () => {
    await api("/api/settings", { method: "PATCH", body: JSON.stringify(settings) });
    alert("Збережено");
  };

  return (
    <div className="p-4 space-y-4 max-w-md mx-auto">
      <header className="flex justify-between">
        <h1 className="text-xl font-bold">Адмін-панель</h1>
        <Link href="/" className="underline text-sm">Головна</Link>
      </header>
      <div className="flex gap-2 flex-wrap">
        {["dashboard", "collection", "payments", "scanner", "settings"].map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-3 py-1 rounded text-sm ${tab === t ? "bg-blue-600 text-white" : "border"}`}>{t}</button>
        ))}
      </div>

      {tab === "dashboard" && dashboard && (
        <div className="space-y-2 border rounded p-3">
          <div>Замовлення: {dashboard.collection?.number}</div>
          <div>Статус: {dashboard.collection?.status}</div>
          <div>Позицій: {dashboard.totalItems}</div>
          <div>Базова сума: {dashboard.baseTotal}</div>
          <div>Комісія: {dashboard.commission}</div>
          <div className="flex gap-2 flex-wrap mt-2">
            <button onClick={advance} className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Наступний статус</button>
            <button onClick={pickup} className="bg-green-600 text-white px-3 py-1 rounded text-sm">Налаштувати видачу</button>
            <button onClick={createCollection} className="border px-3 py-1 rounded text-sm">Новий збір</button>
          </div>
        </div>
      )}

      {tab === "collection" && collection && (
        <div className="space-y-2">
          {collection.items.map((it: any) => (
            <div key={it.id} className="border rounded p-2 text-sm space-y-1">
              <div className="font-mono">{it.itemCode} · {it.user?.firstName}</div>
              <div>{it.temuUrl}</div>
              <div>{it.price} × {it.quantity} = {it.baseTotal} (+{it.commission})</div>
              <button onClick={() => { const p = prompt("Нова ціна:", it.price); if (p) api(`/api/items/${it.id}`, { method: "PATCH", body: JSON.stringify({ price: Number(p) }) }).then(refresh); }} className="text-xs underline">Коригувати ціну</button>
              <button onClick={() => api(`/api/items/${it.id}`, { method: "DELETE" }).then(refresh)} className="text-xs text-red-500 ml-2">Видалити</button>
            </div>
          ))}
        </div>
      )}

      {tab === "payments" && (
        <div className="space-y-2">
          {payments.map((p: any) => (
            <div key={p.id} className="border rounded p-2 text-sm space-y-1">
              <div>{p.user?.firstName} · {p.amount} грн · {p.status}</div>
              {p.note && <div>Примітка: {p.note}</div>}
              {p.status === "PENDING" && (
                <div className="flex gap-2">
                  <button onClick={() => confirmPay(p.id)} className="bg-green-600 text-white px-2 py-1 rounded text-xs">Підтвердити</button>
                  <button onClick={() => rejectPay(p.id)} className="bg-red-600 text-white px-2 py-1 rounded text-xs">Відхилити</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "scanner" && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <input className="border p-2 flex-1 rounded" placeholder="Код/номер" value={lookupCode} onChange={(e) => setLookupCode(e.target.value)} />
            <button onClick={lookup} className="bg-blue-600 text-white px-3 py-2 rounded">Знайти</button>
          </div>
          {lookupItem && (
            <div className="border rounded p-3 space-y-1 text-sm">
              <div className="font-mono">{lookupItem.itemCode} · {lookupItem.pickupCode}</div>
              <div>{lookupItem.user?.firstName}</div>
              <div>Статус: {lookupItem.status}</div>
              <div className="flex gap-2">
                <button onClick={() => issue(lookupItem.id)} className="bg-green-600 text-white px-3 py-1 rounded text-xs">Видати товар</button>
                <button onClick={() => writeoff(lookupItem.id)} className="bg-gray-600 text-white px-3 py-1 rounded text-xs">Списати</button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "settings" && (
        <div className="space-y-2">
          {Object.entries(settings).map(([k, v]) => (
            <div key={k} className="flex gap-2 items-center">
              <label className="text-sm w-40">{k}</label>
              <input className="border p-1 flex-1 rounded" value={String(v)} onChange={(e) => setSettings({ ...settings, [k]: e.target.value })} />
            </div>
          ))}
          <button onClick={saveSettings} className="bg-blue-600 text-white px-4 py-2 rounded">Зберегти</button>
        </div>
      )}
    </div>
  );
}