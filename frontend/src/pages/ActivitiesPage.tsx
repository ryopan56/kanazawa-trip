import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import type {
  Activity,
  CreateActivity,
  UpdateActivity,
} from "../types/activity";
import type { Place } from "../types/place";
import {
  getActivities,
  createActivity,
  updateActivity,
  deleteActivity,
} from "../api/activities";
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

  const [originalActivity, setOriginalActivity] = useState<Activity | null>(
    null,
  );
  const [editActivity, setEditActivity] = useState<Activity | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingActivityId, setDeletingActivityId] = useState<number | null>(
    null,
  );

  const isBusy = isCreating || isUpdating || deletingActivityId !== null;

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

  function toJSTInput(value: string): string {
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
    const formattedParts = formatter.formatToParts(formattedDate);
    const dateParts = Object.fromEntries(
      formattedParts.map((datePart) => [datePart.type, datePart.value]),
    );
    const JSTInputDate = `${dateParts.year}-${dateParts.month}-${dateParts.day}T${dateParts.hour}:${dateParts.minute}`;
    return JSTInputDate;
  }

  function toUtc(value: string): string {
    return new Date(`${value}:00+09:00`).toISOString();
  }

  useEffect(() => {
    async function loadActivities() {
      setLoading(true);
      setError(null);
      setActivities([]);

      setOriginalActivity(null);
      setEditActivity(null);
      setUpdateError(null);

      setIsCreateOpen(false);
      setCreateError(null);
      setDeleteError(null);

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

  async function handleUpdateSubmit() {
    setUpdateError(null);

    if (!originalActivity || !editActivity) return;

    setIsUpdating(true);

    try {
      const activityData: UpdateActivity = {};

      const isStartChanged =
        toJSTInput(originalActivity.start_datetime) !==
        editActivity.start_datetime;

      const oldEndDatetime = originalActivity.end_datetime
        ? toJSTInput(originalActivity.end_datetime)
        : null;
      const newEndDatetime = editActivity.end_datetime?.trim() || null;
      const isEndChanged = oldEndDatetime !== newEndDatetime;

      const oldMemo = originalActivity.memo?.trim() || null;
      const newMemo = editActivity.memo?.trim() || null;

      if (originalActivity.place_id !== editActivity.place_id) {
        activityData.place_id = editActivity.place_id;
      }

      if (originalActivity.name !== editActivity.name) {
        activityData.name = editActivity.name;
      }

      if (originalActivity.category !== editActivity.category) {
        activityData.category = editActivity.category;
      }

      if (isStartChanged || isEndChanged) {
        activityData.start_datetime = isStartChanged
          ? toUtc(editActivity.start_datetime)
          : originalActivity.start_datetime;
        activityData.end_datetime = isEndChanged
          ? newEndDatetime
            ? toUtc(newEndDatetime)
            : null
          : originalActivity.end_datetime;
      }

      if (oldMemo !== newMemo) {
        activityData.memo = newMemo;
      }

      if (Object.keys(activityData).length === 0) {
        setOriginalActivity(null);
        setEditActivity(null);
        return;
      }

      try {
        await updateActivity(
          editActivity.trip_id,
          editActivity.id,
          activityData,
        );
      } catch (errorMessage) {
        console.error(errorMessage);
        // JWTなし/有効期限切れの場合`/login` に遷移させる
        if (errorMessage instanceof Error) {
          if (errorMessage.message === "HTTP 401") {
            navigate("/login", { replace: true });
            return;
          }
        }
        setUpdateError("予定を編集できませんでした");
        return;
      }

      try {
        const data: Activity[] = await getActivities(editActivity.trip_id);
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
        setUpdateError(
          "予定を編集しましたが、予定一覧を取得できませんでした。再度更新せず、ページを再読み込みしてください。",
        );
      } finally {
        setOriginalActivity(null);
        setEditActivity(null);
      }
    } catch (errorMessage) {
      console.error(errorMessage);
      setUpdateError("予定の更新中に予期しないエラーが発生しました");
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleDelete(activityId: number) {
    setDeleteError(null);
    setDeletingActivityId(activityId);

    try {
      try {
        await deleteActivity(numericId, activityId);
        if (activityId === editActivity?.id) {
          setOriginalActivity(null);
          setEditActivity(null);
          setUpdateError(null);
        }
      } catch (errorMessage) {
        console.error(errorMessage);
        // JWTなし/有効期限切れの場合`/login` に遷移させる
        if (errorMessage instanceof Error) {
          if (errorMessage.message === "HTTP 401") {
            navigate("/login", { replace: true });
            return;
          }
        }
        setDeleteError("予定を削除できませんでした");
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
        setDeleteError(
          "予定を削除しましたが、予定一覧を取得できませんでした。再度削除せず、ページを再読み込みしてください。",
        );
      }
    } finally {
      setDeletingActivityId(null);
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
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setOriginalActivity({ ...activity });
                  setEditActivity({
                    ...activity,
                    start_datetime: toJSTInput(activity.start_datetime),
                    end_datetime: activity.end_datetime
                      ? toJSTInput(activity.end_datetime)
                      : null,
                  });
                  setIsCreateOpen(false);
                  setUpdateError(null);
                  setCreateError(null);
                  setDeleteError(null);
                }}
              >
                編集
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  const confirmed = window.confirm(
                    `${activity.name}を削除しますか？`,
                  );
                  if (confirmed) {
                    void handleDelete(activity.id);
                  }
                }}
              >
                {deletingActivityId === activity.id ? "削除中" : "削除"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {deleteError && <p style={{ color: "red" }}>{deleteError}</p>}

      {editActivity && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleUpdateSubmit();
          }}
        >
          <div>
            <h3>予定を編集する</h3>
          </div>
          <div>
            <label>
              予定名：
              <input
                type="text"
                name="name"
                value={editActivity.name}
                placeholder="予定名を編集"
                disabled={isBusy}
                required
                onChange={(e) => {
                  setEditActivity((prev) => {
                    if (prev !== null) {
                      return {
                        ...prev,
                        name: e.target.value,
                      };
                    } else return null;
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
                value={editActivity.category}
                disabled={isBusy}
                required
                onChange={(e) => {
                  setEditActivity((prev) => {
                    if (prev !== null)
                      return {
                        ...prev,
                        category: e.target.value,
                      };
                    else return null;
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
                value={editActivity.place_id ?? ""}
                onChange={(e) => {
                  const placeId =
                    e.target.value === "" ? null : Number(e.target.value);
                  setEditActivity((prev) => {
                    if (prev !== null)
                      return {
                        ...prev,
                        place_id: placeId,
                      };
                    else return null;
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
                value={editActivity.start_datetime}
                disabled={isBusy}
                required
                onChange={(e) => {
                  setEditActivity((prev) => {
                    if (prev !== null)
                      return {
                        ...prev,
                        start_datetime: e.target.value,
                      };
                    else return null;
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
                value={editActivity.end_datetime ?? ""}
                onChange={(e) => {
                  setEditActivity((prev) => {
                    if (prev !== null)
                      return {
                        ...prev,
                        end_datetime: e.target.value,
                      };
                    else return null;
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
                value={editActivity.memo ?? ""}
                disabled={isBusy}
                onChange={(e) => {
                  setEditActivity((prev) => {
                    if (prev !== null)
                      return {
                        ...prev,
                        memo: e.target.value,
                      };
                    else return null;
                  });
                }}
              />
            </label>
          </div>

          <div>
            <button type="submit" disabled={isBusy}>
              {isUpdating ? "更新中" : "更新"}
            </button>
          </div>

          <div>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setOriginalActivity(null);
                setEditActivity(null);
                setUpdateError(null);
                setDeleteError(null);
              }}
            >
              キャンセル
            </button>
          </div>
        </form>
      )}

      {updateError && <p style={{ color: "red" }}>{updateError}</p>}

      <button
        type="button"
        onClick={() => {
          setIsCreateOpen(!isCreateOpen);
          setCreateError(null);
          setOriginalActivity(null);
          setEditActivity(null);
          setUpdateError(null);
          setDeleteError(null);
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
