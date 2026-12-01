export function initDataHeader() {
  // @ts-ignore
  const tg = typeof window !== "undefined" ? window.Telegram?.WebApp : null;
  return { "x-init-data": tg?.initData || "" };
}

export async function api(path: string, options: RequestInit = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...initDataHeader(), ...(options.headers || {}) },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}