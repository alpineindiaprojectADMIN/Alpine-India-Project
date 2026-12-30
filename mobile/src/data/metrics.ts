import { Platform } from "react-native";
import { indiaTime } from "./weather";
import type { ResortID } from "./resorts";

const key = "aip.beta.counts.v1";
const endpoint = "https://aip-mobile-metrics.alpine-india-project.workers.dev/event";
type Signal = ResortID | "map" | "forecast" | "ride" | "installed" | "useful" | "improve" | "bug";
type Choice = "ask" | "off" | "on" | "unavailable";
type State = { choice: Choice; day?: string; first?: boolean; installed?: boolean };
let storageFailed = false;
let opened = false;
let pending = false;
let generation = 0;

function read(): State {
  try {
    if (storageFailed || Platform.OS !== "web" || typeof window === "undefined" ||
        location.origin !== "https://alpineindiaproject.com" || !location.pathname.startsWith("/app/") ||
        navigator.doNotTrack === "1" || (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) {
      return { choice: "unavailable" };
    }
    const data = JSON.parse(localStorage.getItem(key) || "null");
    if (data?.choice === "on" || data?.choice === "off") return data;
    return { choice: "ask" };
  } catch {
    return { choice: "unavailable" };
  }
}

export const choice = () => read().choice;

async function post(body: string) {
  if (choice() !== "on" || !navigator.onLine) return false;
  const task = new AbortController();
  const timeout = setTimeout(() => task.abort(), 5000);
  try {
    const response = await fetch(endpoint, {
      method: "POST", body, credentials: "omit", referrerPolicy: "no-referrer",
      redirect: "error", cache: "no-store", signal: task.signal,
    });
    return response.status === 204;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

function mark(changes: Partial<State>, run: number) {
  const state = read();
  if (run !== generation || state.choice !== "on") return;
  try {
    localStorage.setItem(key, JSON.stringify({ ...state, ...changes }));
  } catch {
    // A failed count must never block the app.
  }
}

export async function signal(event: Signal) {
  const run = generation;
  if (event === "installed" && read().installed) return false;
  const sent = await post(event);
  if (sent && event === "installed") mark({ installed: true }, run);
  return sent;
}

async function launch() {
  const state = read();
  if (state.choice !== "on" || pending || document.visibilityState !== "visible") return;
  const day = indiaTime(Date.now()).slice(0, 10);
  if (opened && day === state.day) return;
  const standalone = window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const platform = /android/i.test(navigator.userAgent) ? "android" :
    /iPhone|iPad|iPod/.test(navigator.userAgent) ? "ios" : "other";
  const codes = ["open", platform, "v0.3.0"];
  if (day !== state.day) {
    codes.push("daily");
    if (state.day) codes.push("returning");
    if (state.day?.slice(0, 7) !== day.slice(0, 7)) codes.push("monthly");
  }
  if (standalone) {
    codes.push("standalone");
    if (!state.first) codes.push("first");
  }
  pending = true;
  const run = generation;
  if (await post(codes.join(",")) && run === generation) {
    opened = true;
    mark({ day, first: Boolean(state.first || standalone) }, run);
  }
  pending = false;
}

export function setChoice(value: "on" | "off" | "ask") {
  generation++;
  opened = false;
  try {
    if (value === "ask") localStorage.removeItem(key);
    else if (choice() !== "unavailable") localStorage.setItem(key, JSON.stringify({ choice: value }));
  } catch {
    // A failed withdrawal must stop this session even if the old value is still readable.
    storageFailed = true;
    try { localStorage.removeItem(key); } catch { /* Storage is blocked. */ }
    return "unavailable";
  }
  if (value === "on") void launch();
  return choice();
}

export function watchMetrics(update: (value: Choice) => void) {
  if (choice() === "unavailable") return;
  const sync = (event: StorageEvent) => {
    if (event.key !== key && event.key !== null) return;
    const value = choice();
    if (value !== "on") {
      generation++;
      opened = false;
    }
    update(value);
  };
  const installed = () => void signal("installed");
  window.addEventListener("storage", sync);
  window.addEventListener("appinstalled", installed);
  window.addEventListener("online", launch);
  document.addEventListener("visibilitychange", launch);
  void launch();
  return () => {
    window.removeEventListener("storage", sync);
    window.removeEventListener("appinstalled", installed);
    window.removeEventListener("online", launch);
    document.removeEventListener("visibilitychange", launch);
  };
}
