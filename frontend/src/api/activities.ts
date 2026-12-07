import type {
  Activity,
  CreateActivity,
  UpdateActivity,
} from "../types/activity";
import { requestJson } from "./client";

export async function getActivities(tripId: number): Promise<Activity[]> {
  return requestJson<Activity[]>(`/api/trips/${tripId}/activities`);
}

export async function createActivity(
  tripId: number,
  activityData: CreateActivity,
): Promise<Activity> {
  const options: RequestInit = {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(activityData),
  };
  return requestJson<Activity>(`/api/trips/${tripId}/activities`, options);
}

export async function updateActivity(
  tripId: number,
  activityId: number,
  activityData: UpdateActivity,
): Promise<Activity> {
  const options: RequestInit = {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(activityData),
  };
  return requestJson<Activity>(
    `/api/trips/${tripId}/activities/${activityId}`,
    options,
  );
}
