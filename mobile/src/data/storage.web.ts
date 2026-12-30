import { key } from "./resorts";

export const load = () => localStorage.getItem(key);
export const save = (value: string) => localStorage.setItem(key, value);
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
  let active = true;
  const fail = () => {
    if (active) update("Offline launch unavailable. Keep this tab open.");
  };
  const timer = setTimeout(fail, 15000);
  navigator.serviceWorker
    .register("/worker.js")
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
