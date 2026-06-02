import { z } from "zod";

export const taskEnergySchema = z.enum(["low", "medium", "high"]);

export const taskSortBySchema = z.enum([
  "position",
  "dueDate",
  "priority",
  "createdAt",
]);

export const taskSortOrderSchema = z.enum(["asc", "desc"]);

export function parseCsvUuids(value: string | undefined): string[] | undefined {
  if (!value) return undefined;
  const items = value.split(",").map((item) => item.trim()).filter(Boolean);
  return items.length > 0 ? items : undefined;
}

export function parseCsvNumbers(value: string | undefined): number[] | undefined {
  if (!value) return undefined;
  const items = value
    .split(",")
    .map((item) => Number.parseInt(item.trim(), 10))
    .filter((item) => !Number.isNaN(item));
  return items.length > 0 ? items : undefined;
}
