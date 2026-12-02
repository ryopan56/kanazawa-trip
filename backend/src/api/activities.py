from fastapi import Request, APIRouter, HTTPException, Depends
from db.activities import get_activities, create_activity
from schemas.activities import ActivityCreate
from auth.dependencies import get_current_user_id

router = APIRouter(prefix="/api/trips/{tid}/activities", tags=["activities"])


@router.get("")
async def list_activities(
    request: Request, tid: int, user_id: int = Depends(get_current_user_id)
):
    env = request.scope["env"]

    activities_list = await get_activities(env.DB, tid, user_id)

    if activities_list is None:
        raise HTTPException(status_code=404, detail="Trip not found")

    return activities_list


@router.post("", status_code=201)
async def create_activity_api(
    request: Request,
    activity: ActivityCreate,
    tid: int,
    user_id: int = Depends(get_current_user_id),
):
    env = request.scope["env"]
    posts = activity.model_dump(mode="json")

    posts["start_datetime"] = activity.start_datetime.strftime("%Y-%m-%dT%H:%M:%SZ")

    if activity.end_datetime is not None:
        posts["end_datetime"] = activity.end_datetime.strftime("%Y-%m-%dT%H:%M:%SZ")

    posteddata = await create_activity(env.DB, tid, posts, user_id)

    if posteddata is None:
        raise HTTPException(status_code=404, detail="Trip or place not found")

    return posteddata
