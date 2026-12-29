import Storage from "expo-sqlite/kv-store";
import { key } from "./demo";

export const load = () => Storage.getItemSync(key);
export const save = (value: string) => Storage.setItemSync(key, value);
export const remove = () => Storage.removeItemSync(key);

export const readyLabel = "Trip details stay on this device.";
export function watchCache(update: (message: string) => void) {
  update(readyLabel);
}
