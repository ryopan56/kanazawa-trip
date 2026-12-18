from fastapi import Request, APIRouter, HTTPException, Depends
from db.expenses import get_expenses, create_expense, update_expense, delete_expense
from db.trips import get_trip
from schemas.expenses import ExpenseCreate, ExpenseUpdate
from auth.dependencies import get_current_user_id

router = APIRouter(prefix="/api/trips/{tid}/expenses", tags=["expenses"])


@router.get("")
async def list_expenses(
    request: Request, tid: int, user_id: int = Depends(get_current_user_id)
):
    env = request.scope["env"]

    expenses_list = await get_expenses(env.DB, tid, user_id)

    if expenses_list is None:
        raise HTTPException(status_code=404, detail="Trip not found")

    return expenses_list


@router.post("", status_code=201)
async def create_expense_api(
    request: Request,
    expense: ExpenseCreate,
    tid: int,
    user_id: int = Depends(get_current_user_id),
):
    env = request.scope["env"]
    posts = expense.model_dump(mode="json")

    # 該当するtripを取得し該当なしなら404、該当あれば旅行期間内の支出か検証
    trip_data = await get_trip(env.DB, tid, user_id)
    if trip_data is None:
        raise HTTPException(status_code=404, detail="Trip not found")
    if (
        posts["expense_date"] < trip_data["start_date"]
        or posts["expense_date"] > trip_data["end_date"]
    ):
        raise HTTPException(
            status_code=422, detail="Expense date must be within the trip period"
        )

    posted_data = await create_expense(env.DB, tid, posts, user_id)

    if posted_data is None:
        raise HTTPException(
            status_code=404,
            detail="Trip not found or Expense date must be within the trip period",
        )

    return posted_data


@router.patch("/{eid}")
async def update_expense_api(
    request: Request,
    expense: ExpenseUpdate,
    tid: int,
    eid: int,
    user_id: int = Depends(get_current_user_id),
):
    env = request.scope["env"]
    updates = expense.model_dump(exclude_unset=True, mode="json")
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    # 該当するtripを取得し該当なしなら404、該当あれば旅行期間内の支出か検証
    trip_data = await get_trip(env.DB, tid, user_id)
    if trip_data is None:
        raise HTTPException(status_code=404, detail="Trip not found")
    if updates.get("expense_date") and (
        updates.get("expense_date") < trip_data["start_date"]
        or updates.get("expense_date") > trip_data["end_date"]
    ):
        raise HTTPException(
            status_code=422, detail="Expense date must be within the trip period"
        )

    update_data = await update_expense(env.DB, tid, updates, user_id, eid)

    if update_data is None:
        raise HTTPException(status_code=404, detail="Expense not found")

    return update_data


@router.delete("/{eid}", status_code=204)
async def delete_expense_api(
    tid: int, eid: int, request: Request, user_id: int = Depends(get_current_user_id)
):
    env = request.scope["env"]
    deleted_expense = await delete_expense(env.DB, tid, user_id, eid)

    if not deleted_expense:
        raise HTTPException(status_code=404, detail="Expense not found")
