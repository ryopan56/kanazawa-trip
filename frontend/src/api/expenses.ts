import type { CreateExpense, Expense, UpdateExpense } from "../types/expense";
import { requestJson, requestNoContent } from "./client";

export async function getExpenses(tripId: number): Promise<Expense[]> {
  return requestJson<Expense[]>(`/api/trips/${tripId}/expenses`);
}

export async function createExpense(
  tripId: number,
  expenseData: CreateExpense,
): Promise<Expense> {
  const options: RequestInit = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(expenseData),
  };
  return requestJson<Expense>(`/api/trips/${tripId}/expenses`, options);
}

export async function updateExpense(
  tripId: number,
  expenseId: number,
  expenseData: UpdateExpense,
): Promise<Expense> {
  const options: RequestInit = {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(expenseData),
  };
  return requestJson<Expense>(
    `/api/trips/${tripId}/expenses/${expenseId}`,
    options,
  );
}

export async function deleteExpense(
  tripId: number,
  expenseId: number,
): Promise<void> {
  const options: RequestInit = {
    method: "DELETE",
  };
  return requestNoContent(
    `/api/trips/${tripId}/expenses/${expenseId}`,
    options,
  );
}
