export type Expense = {
  id: number;
  trip_id: number;
  amount: number;
  category: string;
  expense_date: string;
  memo: string | null;
};

export type CreateExpense = {
  amount: number;
  category: string;
  expense_date: string;
  memo: string | null;
};

export type ExpenseForm = {
  amount: string;
  category: string;
  expense_date: string;
  memo: string | null;
};

export type UpdateExpense = {
  amount?: number;
  category?: string;
  expense_date?: string;
  memo?: string | null;
};
