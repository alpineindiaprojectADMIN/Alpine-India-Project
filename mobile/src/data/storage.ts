import Storage from "expo-sqlite/kv-store";
import { key } from "./resorts";

export const load = () => Storage.getItemSync(key);
export const save = (value: string) => Storage.setItemSync(key, value);
export const read = (name: string) => Storage.getItemSync(name);
export const write = (name: string, value: string) => Storage.setItemSync(name, value);
export const forget = (name: string) => Storage.removeItemSync(name);
export const clear = () => {
  Storage.removeItemSync("aip.demo.trip.v1");
  Storage.removeItemSync(key);
};

export const readyLabel = "Favourites stay on this device.";
export function watchCache(update: (message: string) => void) {
  update(readyLabel);
}
