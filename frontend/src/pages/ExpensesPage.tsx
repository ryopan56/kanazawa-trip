import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import type { CreateExpense, CreateForm, Expense } from "../types/expense";
import { createExpense, getExpenses } from "../api/expenses";
import { ApiError } from "../api/client";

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

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createForm, setCreateForm] = useState<CreateForm>({
    amount: "",
    category: "",
    expense_date: "",
    memo: "",
  });

  const isBusy = isCreating;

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
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.status === 401) {
            navigate("/login", { replace: true });
            return;
          }
        }
        console.error(err);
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

  async function handleCreateSubmit() {
    setCreateError(null);
    setIsCreating(true);

    if (
      !createForm.amount ||
      !Number.isInteger(Number(createForm.amount)) ||
      Number(createForm.amount) <= 0
    ) {
      setIsCreating(false);
      setCreateError("支出額は1円以上の整数を入力してください");
      return;
    }

    const createData: CreateExpense = {
      amount: Number(createForm.amount),
      category: createForm.category,
      expense_date: createForm.expense_date,
      memo: createForm.memo?.trim() || null,
    };

    try {
      try {
        await createExpense(numericId, createData);
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.status === 401) {
            navigate("/login", { replace: true });
            return;
          }
          if (
            err.status === 422 &&
            err.detail === "Expense date must be within the trip period"
          ) {
            setCreateError("支出日は旅行期間内の日付を指定してください");
            return;
          }
        }
        console.error(err);
        setCreateError("支出を登録できませんでした");
        return;
      }

      try {
        const data: Expense[] = await getExpenses(numericId);
        setExpenses(data);
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.status === 401) {
            navigate("/login", { replace: true });
            return;
          }
        }
        console.error(err);
        setCreateError(
          "支出を追加しましたが、支出一覧を取得できませんでした。再度作成せず、ページを再読み込みしてください。",
        );
      } finally {
        setIsCreateOpen(false);
        setCreateForm({
          amount: "",
          category: "",
          expense_date: "",
          memo: "",
        });
      }
    } finally {
      setIsCreating(false);
    }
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

      <button
        type="button"
        onClick={() => {
          setIsCreateOpen(!isCreateOpen);
          setCreateError(null);
        }}
        disabled={isBusy}
      >
        {isCreateOpen ? "閉じる" : "新規支出"}
      </button>

      {isCreateOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleCreateSubmit();
          }}
        >
          <div>
            <h3>支出を登録</h3>
          </div>
          <div>
            <label>
              支出額：
              <input
                type="number"
                name="amount"
                min={1}
                step={1}
                value={createForm.amount}
                disabled={isBusy}
                required
                onChange={(e) => {
                  setCreateForm((prev) => {
                    return {
                      ...prev,
                      amount: e.target.value,
                    };
                  });
                }}
              />
            </label>
          </div>

          <div>
            <label>
              カテゴリ：
              <select
                name="category"
                value={createForm.category}
                disabled={isBusy}
                required
                onChange={(e) => {
                  setCreateForm((prev) => {
                    return {
                      ...prev,
                      category: e.target.value,
                    };
                  });
                }}
              >
                <option value="">選択してください</option>
                <option value="飲食">飲食</option>
                <option value="宿泊">宿泊</option>
                <option value="移動">移動</option>
                <option value="お買い物">お買い物</option>
                <option value="娯楽・サービス">娯楽・サービス</option>
              </select>
            </label>
          </div>

          <div>
            <label>
              支出日：
              <input
                type="date"
                name="expense_date"
                value={createForm.expense_date}
                disabled={isBusy}
                required
                onChange={(e) => {
                  setCreateForm((prev) => {
                    return {
                      ...prev,
                      expense_date: e.target.value,
                    };
                  });
                }}
              />
            </label>
          </div>

          <div>
            <label>
              メモ（任意）：
              <textarea
                name="memo"
                placeholder="自由にお書きください"
                value={createForm.memo ?? ""}
                disabled={isBusy}
                onChange={(e) => {
                  setCreateForm((prev) => {
                    return {
                      ...prev,
                      memo: e.target.value,
                    };
                  });
                }}
              />
            </label>
          </div>

          <button type="submit" disabled={isBusy}>
            {isCreating ? "登録中..." : "登録"}
          </button>
        </form>
      )}
      {createError && <p style={{ color: "red" }}>{createError}</p>}
    </>
  );
}
