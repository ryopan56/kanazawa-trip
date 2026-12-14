import type { Expense } from "../types/expense";
import { requestJson } from "./client";

export async function getExpenses(tripId: number): Promise<Expense[]> {
  return requestJson<Expense[]>(`/api/trips/${tripId}/expenses`);
}
