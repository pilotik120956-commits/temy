"use client";

import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const prefersDark =
      stored === "dark" ||
      (!stored && window.Telegram?.WebApp?.colorScheme === "dark");
    setDark(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  return (
    <button
      onClick={toggle}
      className="rounded-full border px-3 py-1 text-sm font-medium shadow-sm hover:bg-gray-100 dark:hover:bg-gray-800"
      aria-label="Перемикач теми"
    >
      {dark ? "☀️ Світла" : "🌙 Темна"}
    </button>
  );
}