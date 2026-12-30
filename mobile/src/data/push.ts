import { Platform } from "react-native";
import type { Rules } from "./alerts";
import { ids, type ResortID } from "./resorts";
import { read, write, forget } from "./storage";

const endpoint = "https://aip-weather-alerts.alpine-india-project.workers.dev";
const key = "aip.push.v1";
type Device = { secret: string; id?: ResortID; rules?: Rules; expires?: number };

export function device(): Device | undefined {
  try {
    const data = JSON.parse(read(key) || "null");
    if (/^[a-f0-9]{64}$/.test(data?.secret) && (!data.id || ids.includes(data.id))) return data;
  } catch { /* Unavailable storage cannot enrol. */ }
}
export function supported() {
  return Platform.OS === "web" && typeof window !== "undefined" &&
    location.origin === "https://alpineindiaproject.com" && location.pathname.startsWith("/app/") &&
    "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
async function service(path: string, data?: unknown) {
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 12000);
  try {
    const result = await fetch(endpoint + path, {
      method: data ? "POST" : "GET", body: data ? JSON.stringify(data) : undefined,
      redirect: "error", credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: abort.signal,
    });
    if (result.status === 409) throw Error("capacity");
    if (!result.ok) throw Error("unavailable");
    return await result.text();
  } finally { clearTimeout(timeout); }
}
export async function prepare() {
  const reg = await navigator.serviceWorker.getRegistration("/app/");
  if (!reg?.active || reg.scope !== location.origin + "/app/") throw Error("offline");
  const publicKey = await service("/key");
  if (!/^B[\w-]{86}$/.test(publicKey)) throw Error("key");
  return { reg, publicKey };
}
export async function subscribe(setup: Awaited<ReturnType<typeof prepare>>, id: ResortID, rules: Rules) {
  const prior = device();
  const secret = prior?.secret ?? Array.from(crypto.getRandomValues(new Uint8Array(32)),
    b => b.toString(16).padStart(2, "0")).join("");
  if (!prior) write(key, JSON.stringify({ secret }));
  // Call directly in the button gesture for Home Screen web apps.
  const sub = await setup.reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: setup.publicKey });
  const expires = Number(await service("/save", { secret, subscription: sub.toJSON(), id, rules }));
  if (!Number.isSafeInteger(expires) || expires <= Date.now()) throw Error("unavailable");
  write(key, JSON.stringify({secret, id, rules, expires}));
}
export async function unsubscribe() {
  const prior = device();
  if (!prior) return;
  const reg = await navigator.serviceWorker.getRegistration("/app/");
  const sub = reg?.scope === location.origin + "/app/" ? await reg.pushManager.getSubscription() : null;
  if (sub) await sub.unsubscribe();
  await service("/remove", { secret: prior.secret });
  forget(key);
}
