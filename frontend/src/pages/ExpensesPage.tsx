import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import type { Expense } from "../types/expense";
import { getExpenses } from "../api/expenses";

export default function ExpensesPage() {
  const { tid } = useParams();
  const numericId = Number(tid);
  const navigate = useNavigate();

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const totalAmount = expenses.reduce((sum, expense) => {
    return sum + expense.amount;
  }, 0);

  useEffect(() => {
    async function loadExpenses() {
      setLoading(true);
      setError(null);
      setExpenses([]);

      if (!tid || !Number.isInteger(numericId) || numericId <= 0) {
        setError("ページが見つかりません");
        setLoading(false);
        return;
      }

      try {
        const data: Expense[] = await getExpenses(numericId);
        setExpenses(data);
      } catch (errorMessage) {
        console.error(errorMessage);
        if (errorMessage instanceof Error) {
          if (errorMessage.message === "HTTP 401") {
            navigate("/login", { replace: true });
            return;
          }
        }
        setError("支出一覧を取得できませんでした");
      } finally {
        setLoading(false);
      }
    }

    loadExpenses();
  }, [tid, numericId, navigate]);

  if (loading) {
    return <p>読み込み中</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  return (
    <>
      {expenses.length === 0 ? (
        <p>支出の登録がありません</p>
      ) : (
        <>
          <p>合計金額：{totalAmount}円</p>
          <ul>
            {expenses.map((expense) => (
              <li key={expense.id}>
                {expense.expense_date} / {expense.category} / {expense.amount}円
                / {expense.memo ?? "メモなし"}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
