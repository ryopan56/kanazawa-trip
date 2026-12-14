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
