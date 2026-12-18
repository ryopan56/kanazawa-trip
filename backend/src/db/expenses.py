async def get_expenses(db, tid: int, user_id: int):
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

    expense_list = (
        await db.prepare("""
        SELECT E.id,
          E.trip_id,
          E.amount,
          E.category,
          E.expense_date,
          E.memo
        FROM expenses AS E
        WHERE E.trip_id = ?
        AND EXISTS (
        SELECT 1
        FROM trip_users AS TU
        WHERE TU.user_id = ?
        AND TU.trip_id = E.trip_id)
        ORDER BY E.expense_date, E.id
        """)
        .bind(tid, user_id)
        .run()
    )
    return expense_list.results


async def create_expense(db, tid: int, posts, user_id: int):
    result = (
        await db.prepare("""
            INSERT INTO expenses (
            trip_id,
            amount,
            category,
            expense_date,
            memo)
        SELECT ?, ?, ?, ?, ?
        WHERE EXISTS (
            SELECT 1
            FROM trip_users
            WHERE trip_id = ?
            AND user_id = ?)
        AND EXISTS (
            SELECT 1
            FROM trips
            WHERE id = ?
            AND start_date <= ?
            AND end_date >= ?)
        RETURNING id, trip_id, amount, category, expense_date, memo
        """)
        .bind(
            tid,
            posts["amount"],
            posts["category"],
            posts["expense_date"],
            posts["memo"],
            tid,
            user_id,
            tid,
            posts["expense_date"],
            posts["expense_date"],
        )
        .run()
    )

    if not result.results:
        return None

    return result.results[0]


async def update_expense(db, tid: int, updates, user_id: int, eid: int):
    columns = {"amount", "category", "expense_date", "memo"}

    set_sql_parts = []

    values = []

    for key, value in updates.items():
        if key not in columns:
            continue

        set_sql_parts.append(f"{key} = ?")
        values.append(value)

    values.extend(
        [
            eid,
            tid,
            user_id,
            tid,
            updates.get("expense_date"),
            tid,
            updates.get("expense_date"),
            updates.get("expense_date"),
        ]
    )

    sql = f"""
        UPDATE expenses
        SET {", ".join(set_sql_parts)}, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        AND trip_id = ?
        AND EXISTS (
            SELECT 1
            FROM trip_users
            WHERE trip_users.user_id = ?
            AND trip_users.trip_id = ?)
        AND (
            ? IS NULL
            OR EXISTS (
                SELECT 1
                FROM trips
                WHERE id = ?
                AND start_date <= ?
                AND end_date >= ?)
           )
        RETURNING id, trip_id, amount, category, expense_date, memo
        """

    result = await db.prepare(sql).bind(*values).run()

    if not result.results:
        return None

    return result.results[0]


async def delete_expense(db, tid, user_id, eid):
    result = (
        await db.prepare("""
        DELETE FROM expenses
        WHERE id = ? AND trip_id = ?
        AND EXISTS (
            SELECT 1
            FROM trip_users
            WHERE trip_id = ?
            AND user_id = ?)
        RETURNING id
        """)
        .bind(eid, tid, tid, user_id)
        .run()
    )

    return bool(result.results)
