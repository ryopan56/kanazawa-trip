async def get_trips(db, user_id):
    result = (
        await db.prepare("""
        SELECT T.id, T.name, T.start_date, T.end_date
        FROM trips AS T
        INNER JOIN trip_users AS TU
        ON T.id = TU.trip_id
        WHERE TU.user_id = ?
        ORDER BY T.start_date, T.id
        """)
        .bind(user_id)
        .run()
    )

    return result.results


async def get_trip(db, tid: int, user_id: int):
    result = (
        await db.prepare("""
        SELECT T.id, T.start_date, T.end_date
        FROM trips AS T
        INNER JOIN trip_users AS TU
        ON T.id = TU.trip_id
        WHERE TU.user_id = ?
        AND T.id = ?
        """)
        .bind(user_id, tid)
        .run()
    )

    if not result.results:
        return None

    return result.results[0]


async def create_trip(db, name, start_date, end_date, user_id):
    result = await db.batch(
        [
            db.prepare("""
            INSERT INTO trips (name, start_date, end_date) Values(?, ?, ?)
            RETURNING id, name, start_date, end_date
            """).bind(name, start_date, end_date),
            db.prepare("""
            INSERT INTO trip_users(user_id, trip_id, role)
            Values(?, last_insert_rowid(), 'owner')
            """).bind(user_id),
        ]
    )

    return result[0].results[0]


async def update_trip(db, tid, updates, user_id):
    columns = {"name", "start_date", "end_date"}

    # SET句に埋め込むSQLのリスト
    set_sql_parts = []
    # 旅行期間検証用のWHERE句に埋め込むSQL
    period_check_sql = ""

    # placeholderにbindする値のリスト
    values = []

    # 受け取ったupdateのうちcolumnsにない（想定外の）値を排除し各リストに追加
    for key, value in updates.items():
        if key not in columns:
            continue

        set_sql_parts.append(f"{key} = ?")
        values.append(value)

    values.extend([tid, user_id])

    if "start_date" in updates:
        period_check_sql = """
            AND NOT EXISTS (
                SELECT 1
                FROM expenses AS E
                WHERE E.trip_id = T.id
                AND (
                    E.expense_date < ?
                    OR E.expense_date > ?
                )
            )
        
            AND NOT EXISTS (
                SELECT 1
                FROM activities AS A
                WHERE A.trip_id = T.id
                AND (
                    date(A.start_datetime, '+9 hours') < ?
                    OR date(A.start_datetime, '+9 hours') > ?
                    OR date(A.end_datetime, '+9 hours') > ?
                )
            )
            """
        values.extend(
            [
                updates["start_date"],
                updates["end_date"],
                updates["start_date"],
                updates["end_date"],
                updates["end_date"],
            ]
        )

    sql = f"""
        UPDATE trips AS T
        SET {", ".join(set_sql_parts)}, updated_at = CURRENT_TIMESTAMP
        WHERE id = ? AND EXISTS (
        SELECT 1
        FROM trip_users AS TU
        WHERE TU.user_id = ?
        AND TU.trip_id = T.id)

        {period_check_sql}

        RETURNING id, name, start_date, end_date
        """

    result = await db.prepare(sql).bind(*values).run()

    if not result.results:
        if "start_date" not in updates:
            return None, "not_found"

        check_result = (
            await db.prepare("""
            SELECT
                EXISTS (
                    SELECT 1
                    FROM expenses AS E
                    WHERE E.trip_id = T.id
                    AND (
                        E.expense_date < ?
                        OR E.expense_date > ?    
                    )
                ) AS has_invalid_expenses,
                EXISTS (
                    SELECT 1
                    FROM activities AS A
                    WHERE A.trip_id = T.id
                    AND (
                        date(A.start_datetime, '+9 hours') < ?
                        OR date(A.start_datetime, '+9 hours') > ?
                        OR date(A.end_datetime, '+9 hours') > ?
                    )
                ) AS has_invalid_activities
            FROM trips AS T
            INNER JOIN trip_users AS TU
                ON T.id = TU.trip_id
            WHERE T.id = ?
            AND TU.user_id = ?
            """)
            .bind(
                updates["start_date"],
                updates["end_date"],
                updates["start_date"],
                updates["end_date"],
                updates["end_date"],
                tid,
                user_id,
            )
            .run()
        )

        if not check_result.results:
            return None, "not_found"

        row = check_result.results[0]

        if row["has_invalid_expenses"] == 1 and row["has_invalid_activities"] == 1:
            return None, "both"
        elif row["has_invalid_activities"] == 1:
            return None, "activities"
        elif row["has_invalid_expenses"] == 1:
            return None, "expenses"
        else:
            return None, "conflict"

    return result.results[0], None


async def delete_trip(db, tid, user_id):
    result = (
        await db.prepare("""
  DELETE FROM trips
  WHERE id = ? AND EXISTS (
  SELECT 1
  FROM trip_users
  WHERE trip_users.user_id = ?
  AND trip_users.trip_id = trips.id
  AND trip_users.role = ?)
  RETURNING id
  """)
        .bind(tid, user_id, "owner")
        .run()
    )

    return bool(result.results)
