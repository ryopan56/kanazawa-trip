async def get_activities(db, tid: int, user_id: int):
    result = (
        await db.prepare("""
        SELECT 1
        FROM trip_users
        WHERE trip_users.trip_id = ?
        AND trip_users.user_id = ?
        """)
        .bind(tid, user_id)
        .run()
    )

    if not result.results:
        return None

    activity_list = (
        await db.prepare("""
        SELECT A.id,
          A.trip_id,
          A.place_id,
          A.name,
          A.category,
          A.start_datetime,
          A.end_datetime,
          A.memo
        FROM activities AS A
        WHERE A.trip_id = ?
        AND EXISTS (
        SELECT 1
        FROM trip_users AS TU
        WHERE TU.user_id = ?
        AND TU.trip_id = A.trip_id)
        ORDER BY A.start_datetime, A.id
        """)
        .bind(tid, user_id)
        .run()
    )
    return activity_list.results


async def create_activity(db, tid, posts, user_id):
    result = (
        await db.prepare("""
        INSERT INTO activities (
            trip_id,
            place_id,
            name,
            category,
            start_datetime,
            end_datetime,
            memo)
        SELECT ?, ?, ?, ?, ?, ?, ?
        WHERE EXISTS (
            SELECT 1
            FROM trip_users
            WHERE trip_id = ?
            AND user_id = ?)
        AND (
            ? IS NULL
            OR EXISTS (
                SELECT 1
                FROM places
                WHERE id = ?
                AND trip_id = ?)
            )
        AND EXISTS (
            SELECT 1
            FROM trips
            WHERE id = ?
            AND start_date <= date(?, '+9 hours')
            AND end_date >= date(?, '+9 hours')
            AND (
                ? IS NULL
                OR end_date >= date(?, '+9 hours')
                )
            )
        RETURNING
            id, trip_id, place_id, name, category, start_datetime, end_datetime, memo
        """)
        .bind(
            tid,
            posts["place_id"],
            posts["name"],
            posts["category"],
            posts["start_datetime"],
            posts["end_datetime"],
            posts["memo"],
            tid,
            user_id,
            posts["place_id"],
            posts["place_id"],
            tid,
            tid,
            posts["start_datetime"],
            posts["start_datetime"],
            posts["end_datetime"],
            posts["end_datetime"],
        )
        .run()
    )

    if not result.results:
        return None

    return result.results[0]


async def update_activity(db, tid, updates, user_id, aid):
    columns = {"place_id", "name", "category", "start_datetime", "end_datetime", "memo"}

    set_sql_parts = []
    values = []

    for key, value in updates.items():
        if key not in columns:
            continue

        set_sql_parts.append(f"{key} = ?")
        values.append(value)

    pid = updates.get("place_id")
    start_datetime = updates.get("start_datetime")
    end_datetime = updates.get("end_datetime")

    sql = f"""
        UPDATE activities
        SET {",".join(set_sql_parts)}, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        AND trip_id = ?
        AND EXISTS (
        SELECT 1
        FROM trip_users
        WHERE trip_users.trip_id = ?
        AND trip_users.user_id = ?)
        AND (
            ? IS NULL
            OR EXISTS (
                SELECT 1
                FROM places
                WHERE places.id = ?
                AND places.trip_id = ?)
            )
        AND (
            ? IS NULL
            OR EXISTS (
                SELECT 1
                FROM trips
                WHERE id = ?
                AND start_date <= date(?, '+9 hours')
                AND end_date >= date(?, '+9 hours')
                AND (
                    ? IS NULL
                    OR end_date >= date(?, '+9 hours')
                    )
                )
            )
        RETURNING
            id, trip_id, place_id, name, category, start_datetime, end_datetime, memo
        """

    result = (
        await db.prepare(sql)
        .bind(
            *values,
            aid,
            tid,
            tid,
            user_id,
            pid,
            pid,
            tid,
            start_datetime,
            tid,
            start_datetime,
            start_datetime,
            end_datetime,
            end_datetime,
        )
        .run()
    )

    if not result.results:
        return None

    return result.results[0]


async def delete_activity(db, tid, user_id, aid):
    result = (
        await db.prepare("""
        DELETE FROM activities
        WHERE id = ? AND trip_id = ?
        AND EXISTS (
        SELECT 1
        FROM trip_users
        WHERE trip_users.trip_id = ?
        AND trip_users.user_id = ?)
        RETURNING id
        """)
        .bind(aid, tid, tid, user_id)
        .run()
    )

    return bool(result.results)
