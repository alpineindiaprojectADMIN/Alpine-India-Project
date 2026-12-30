import { key } from "./resorts";

export const load = () => localStorage.getItem(key);
export const save = (value: string) => localStorage.setItem(key, value);
export const read = (name: string) => localStorage.getItem(name);
export const write = (name: string, value: string) => localStorage.setItem(name, value);
export const forget = (name: string) => localStorage.removeItem(name);
export const clear = () => {
  localStorage.removeItem("aip.demo.trip.v1");
  localStorage.removeItem(key);
};

export const readyLabel = "Checking offline access…";
export function watchCache(update: (message: string) => void) {
  if (!document.querySelector('meta[name="aip-preview"]') || !("serviceWorker" in navigator)) {
    update("Offline launch unavailable in this browser or development mode.");
    return;
  }
  // Only the isolated local preview may register at the origin root.
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const scope = new URL("./", location.href).pathname;
  if (scope !== "/app/" && !(local && scope === "/")) {
    update("Offline launch unavailable at this address.");
    return;
  }
  let active = true;
  const fail = () => {
    if (active) update("Offline launch unavailable. Keep this tab open.");
  };
  const timer = setTimeout(fail, 15000);
  navigator.serviceWorker
    .register(scope + "worker.js", { scope, updateViaCache: "none" })
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      clearTimeout(timer);
      if (active) update("Preview ready offline");
    })
    .catch(fail);
  return () => {
    active = false;
    clearTimeout(timer);
  };
}
