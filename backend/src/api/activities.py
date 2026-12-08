from fastapi import Request, APIRouter, HTTPException, Depends
from db.activities import (
    get_activities,
    create_activity,
    update_activity,
    delete_activity,
)
from schemas.activities import ActivityCreate, ActivityUpdate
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


@router.patch("/{aid}")
async def update_activity_api(
    request: Request,
    activity: ActivityUpdate,
    tid: int,
    aid: int,
    user_id: int = Depends(get_current_user_id),
):
    env = request.scope["env"]
    updates = activity.model_dump(exclude_unset=True, mode="json")

    if activity.start_datetime is not None:
        updates["start_datetime"] = activity.start_datetime.strftime(
            "%Y-%m-%dT%H:%M:%SZ"
        )
    if activity.end_datetime is not None:
        updates["end_datetime"] = activity.end_datetime.strftime("%Y-%m-%dT%H:%M:%SZ")

    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    update_data = await update_activity(env.DB, tid, updates, user_id, aid)
    if update_data is None:
        raise HTTPException(status_code=404, detail="Activity not found")

    return update_data


@router.delete("/{aid}", status_code=204)
async def delete_activity_api(
    tid: int, aid: int, request: Request, user_id: int = Depends(get_current_user_id)
):
    env = request.scope["env"]
    deleted_activity = await delete_activity(env.DB, tid, user_id, aid)

    if not deleted_activity:
        raise HTTPException(status_code=404, detail="Activity not found")
