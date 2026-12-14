from fastapi import Request, APIRouter, HTTPException, Depends
from db.expenses import get_expenses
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
