"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api";
import { ThemeToggle } from "@/components/ThemeToggle";
import Link from "next/link";

export default function Home() {
  const { user, loading } = useAuth();
  const [collection, setCollection] = useState<any>(null);
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLoc, setSelectedLoc] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ temuUrl: "", title: "", sizeColor: "", price: "", quantity: "1" });

  const refresh = async () => {
    const c = await api("/api/collections/current");
    setCollection(c.collection);
  };

  useEffect(() => {
    if (user) {
      refresh();
      api("/api/locations").then((d) => setLocations(d.locations));
    }
  }, [user]);

  if (loading) return <div className="p-6">Завантаження...</div>;
  if (!user) return <div className="p-6">Відкрийте застосунок через Telegram.</div>;

  // region onboarding
  if (!user.regionConfirmedAt) {
    const confirm = async () => {
      await api("/api/me", { method: "PATCH", body: JSON.stringify({ locationId: selectedLoc }) });
      window.location.reload();
    };
    const loc = locations.find((l) => l.id === selectedLoc);
    const blocked = loc && !loc.isServiceArea;
    return (
      <div className="p-6 space-y-4">
        <h1 className="text-2xl font-bold">Підтвердження регіону</h1>
        <p>Сервіс працює для мешканців Кагарлика та прилеглих сіл.</p>
        <select className="border p-2 w-full rounded" value={selectedLoc} onChange={(e) => setSelectedLoc(e.target.value)}>
          <option value="">Оберіть населений пункт</option>
          {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        {blocked && <p className="text-red-500">На жаль, ваш регіон не обслуговується.</p>}
        <button disabled={!selectedLoc || blocked} onClick={confirm} className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50">
          Підтвердити
        </button>
      </div>
    );
  }

  const threshold = collection?.thresholdAmount || 400;
  const current = collection?.currentAmount || 0;
  const pct = Math.min(100, (current / threshold) * 100);

  const calc = () => {
    const p = Number(form.price) || 0;
    const q = Number(form.quantity) || 1;
    const base = p * q;
    const comm = Math.round(base * 0.10 * 100) / 100;
    return { base, comm, total: base + comm };
  };
  const c = calc();

  const addItem = async () => {
    if (!collection) return;
    await api(`/api/collections/${collection.id}/items`, {
      method: "POST",
      body: JSON.stringify({ ...form, price: Number(form.price), quantity: Number(form.quantity) }),
    });
    setShowForm(false);
    setForm({ temuUrl: "", title: "", sizeColor: "", price: "", quantity: "1" });
    refresh();
  };

  return (
    <div className="p-4 space-y-4 max-w-md mx-auto">
      <header className="flex justify-between items-center">
        <h1 className="text-xl font-bold">Temu Group Buy</h1>
        <div className="flex gap-2">
          <ThemeToggle />
          <Link href="/my-orders" className="text-sm underline">Мої замовлення</Link>
          {user.role === "ADMIN" && <Link href="/admin" className="text-sm underline text-red-500">Адмін</Link>}
        </div>
      </header>

      {collection && (
        <div className="border rounded p-3 space-y-2">
          <div className="flex justify-between text-sm">
            <span>Замовлення №{collection.number}</span>
            <span>{collection.status}</span>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded h-3">
            <div className="bg-green-500 h-3 rounded" style={{ width: `${pct}%` }} />
          </div>
          <div className="text-sm">Зібрано {current.toFixed(2)} грн із {threshold} грн</div>
        </div>
      )}

      {!showForm ? (
        <button onClick={() => setShowForm(true)} className="w-full bg-blue-600 text-white py-2 rounded" disabled={!collection || collection.status !== "COLLECTING"}>
          Додати товар
        </button>
      ) : (
        <div className="border rounded p-3 space-y-2">
          <input className="border p-2 w-full rounded" placeholder="Посилання Temu" value={form.temuUrl} onChange={(e) => setForm({ ...form, temuUrl: e.target.value })} />
          <input className="border p-2 w-full rounded" placeholder="Назва (опц.)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input className="border p-2 w-full rounded" placeholder="Розмір/колір" value={form.sizeColor} onChange={(e) => setForm({ ...form, sizeColor: e.target.value })} />
          <input className="border p-2 w-full rounded" type="number" placeholder="Ціна (грн)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
          <input className="border p-2 w-full rounded" type="number" placeholder="Кількість" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
          <div className="text-sm space-y-1">
            <div>Ціна на Temu: {c.base} грн</div>
            <div>Комісія (+10%): {c.comm} грн</div>
            <div className="font-bold">До сплати: {c.total} грн</div>
          </div>
          <div className="flex gap-2">
            <button onClick={addItem} className="bg-green-600 text-white px-4 py-2 rounded">Додати</button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded border">Скасувати</button>
          </div>
        </div>
      )}
    </div>
  );
}