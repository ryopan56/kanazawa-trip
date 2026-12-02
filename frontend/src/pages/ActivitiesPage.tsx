import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import type { Activity, CreateActivity } from "../types/activity";
import type { Place } from "../types/place";
import { getActivities, createActivity } from "../api/activities";
import { getPlaces } from "../api/places";

export default function ActivitiesPage() {
  const { tid } = useParams();
  const numericId = Number(tid);
  const navigate = useNavigate();

  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [places, setPlaces] = useState<Place[]>([]);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [isPlaceLoading, setIsPlaceLoading] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createForm, setCreateForm] = useState<CreateActivity>({
    place_id: null,
    name: "",
    category: "",
    start_datetime: "",
    end_datetime: "",
    memo: "",
  });

  const isBusy = isCreating;

  function formatJST(value: string): string {
    const formattedDate = new Date(value);
    const formatter = new Intl.DateTimeFormat("ja-JP", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    return formatter.format(formattedDate);
  }

  useEffect(() => {
    async function loadActivities() {
      setLoading(true);
      setError(null);

      if (!tid || !Number.isInteger(numericId) || numericId <= 0) {
        setError("ページが見つかりません");
        setLoading(false);
        return;
      }

      try {
        const data: Activity[] = await getActivities(numericId);
        setActivities(data);
      } catch (errorMessage) {
        console.error(errorMessage);
        // JWTなし/有効期限切れの場合`/login` に遷移させる
        if (errorMessage instanceof Error) {
          if (errorMessage.message === "HTTP 401") {
            navigate("/login", { replace: true });
            return;
          }
        }
        setError("予定一覧を取得できませんでした");
      } finally {
        setLoading(false);
      }
    }

    loadActivities();
  }, [tid, numericId, navigate]);

  useEffect(() => {
    async function loadPlaces() {
      setPlacesError(null);
      setIsPlaceLoading(true);
      setPlaces([]);
      setCreateForm({
        place_id: null,
        name: "",
        category: "",
        start_datetime: "",
        end_datetime: "",
        memo: "",
      });

      if (!tid || !Number.isInteger(numericId) || numericId <= 0) {
        setIsPlaceLoading(false);
        return;
      }

      try {
        const data: Place[] = await getPlaces(numericId);
        setPlaces(data);
      } catch (errorMessage) {
        console.error(errorMessage);
        // JWTなし/有効期限切れの場合`/login` に遷移させる
        if (errorMessage instanceof Error) {
          if (errorMessage.message === "HTTP 401") {
            navigate("/login", { replace: true });
            return;
          }
        }
        setPlacesError("場所一覧を取得できませんでした");
      } finally {
        setIsPlaceLoading(false);
      }
    }
    loadPlaces();
  }, [navigate, numericId, tid]);

  if (loading) {
    return <p>読み込み中</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }

  async function handleCreateSubmit() {
    setCreateError(null);
    setIsCreating(true);

    function toUtc(value: string): string {
      return new Date(`${value}:00+09:00`).toISOString();
    }

    try {
      const createData = {
        place_id: createForm.place_id,
        name: createForm.name,
        category: createForm.category,
        start_datetime: toUtc(createForm.start_datetime),
        end_datetime: createForm.end_datetime
          ? toUtc(createForm.end_datetime)
          : null,
        memo: createForm.memo?.trim() || null,
      };

      try {
        await createActivity(numericId, createData);
      } catch (errorMessage) {
        console.error(errorMessage);
        // JWTなし/有効期限切れの場合`/login` に遷移させる
        if (errorMessage instanceof Error) {
          if (errorMessage.message === "HTTP 401") {
            navigate("/login", { replace: true });
            return;
          }
        }
        setCreateError("予定を追加できませんでした");
        return;
      }

      try {
        const data: Activity[] = await getActivities(numericId);
        setActivities(data);
      } catch (errorMessage) {
        console.error(errorMessage);
        // JWTなし/有効期限切れの場合`/login` に遷移させる
        if (errorMessage instanceof Error) {
          if (errorMessage.message === "HTTP 401") {
            navigate("/login", { replace: true });
            return;
          }
        }
        setCreateError(
          "予定を追加しましたが、予定一覧を取得できませんでした。再度予定を作成せず、ページを再読み込みしてください。",
        );
      } finally {
        setIsCreateOpen(false);
        setCreateForm({
          place_id: null,
          name: "",
          category: "",
          start_datetime: "",
          end_datetime: "",
          memo: "",
        });
      }
    } catch (errormessage) {
      console.error(errormessage);
      setCreateError("予定の登録中に予期しないエラーが発生しました");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <>
      {activities.length === 0 ? (
        <p>予定の登録がありません</p>
      ) : (
        <ul>
          {activities.map((activity) => (
            <li key={activity.id}>
              {activity.name}
              {activity.category}
              {formatJST(activity.start_datetime)}
              {activity.end_datetime && `~ ${formatJST(activity.end_datetime)}`}
              {activity.memo}
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() => {
          setIsCreateOpen(!isCreateOpen);
          setCreateError(null);
        }}
        disabled={isBusy}
      >
        {isCreateOpen ? "閉じる" : "新規予定"}
      </button>

      {isCreateOpen && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleCreateSubmit();
          }}
        >
          <div>
            <h3>予定を登録</h3>
          </div>
          <div>
            <label>
              予定名：
              <input
                type="text"
                name="name"
                value={createForm.name}
                placeholder="予定名を入力"
                disabled={isBusy}
                required
                onChange={(e) => {
                  setCreateForm((prev) => {
                    return {
                      ...prev,
                      name: e.target.value,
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
                <option value="グルメ">グルメ</option>
                <option value="ショッピング">ショッピング</option>
                <option value="歴史">歴史</option>
                <option value="文化">文化</option>
                <option value="自然">自然</option>
                <option value="宿泊">宿泊</option>
                <option value="その他">その他</option>
              </select>
            </label>
          </div>

          <div>
            <label>
              場所（任意）：
              <select
                name="place_id"
                disabled={isBusy || isPlaceLoading || placesError !== null}
                value={createForm.place_id ?? ""}
                onChange={(e) => {
                  const placeId =
                    e.target.value === "" ? null : Number(e.target.value);
                  setCreateForm((prev) => {
                    return {
                      ...prev,
                      place_id: placeId,
                    };
                  });
                }}
              >
                <option value="">選択してください</option>
                {places.map((place) => (
                  <option key={place.id} value={place.id}>
                    {place.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {placesError && <p style={{ color: "red" }}>{placesError}</p>}

          <div>
            <label>
              開始日時：
              <input
                type="datetime-local"
                name="start_datetime"
                value={createForm.start_datetime}
                disabled={isBusy}
                required
                onChange={(e) => {
                  setCreateForm((prev) => {
                    return {
                      ...prev,
                      start_datetime: e.target.value,
                    };
                  });
                }}
              />
            </label>
          </div>

          <div>
            <label>
              終了日時：
              <input
                type="datetime-local"
                name="end_datetime"
                disabled={isBusy}
                value={createForm.end_datetime ?? ""}
                onChange={(e) => {
                  setCreateForm((prev) => {
                    return {
                      ...prev,
                      end_datetime: e.target.value,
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
