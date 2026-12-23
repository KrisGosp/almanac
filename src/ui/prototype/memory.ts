// PROTOTYPE, throwaway. Stands in for platform/storage in development: fake data in memory, reset by a reload.
import { emptyData } from "../../domain/data";
import * as storage from "../../platform/storage";
import { fakeData } from "./fakeData";

export const prototyping = process.env.NODE_ENV !== "production";

let raw: string | null = null;

function memoryRaw(): string {
  raw ??= JSON.stringify(new URLSearchParams(window.location.search).get("data") === "empty" ? emptyData : fakeData(Date.now()));
  return raw;
}

export const readRaw = () => (prototyping ? memoryRaw() : storage.readRaw());
export const writeRaw = (value: string) => {
  if (prototyping) raw = value;
  else storage.writeRaw(value);
};
export const backupRaw = (value: string, nowMs: number) => {
  if (!prototyping) storage.backupRaw(value, nowMs);
};
export const onExternalChange = (listener: () => void) => (prototyping ? () => {} : storage.onExternalChange(listener));
