from pydantic import BaseModel, Field
from datetime import date
from typing import Literal

ExpenseCategory = Literal["飲食", "宿泊", "移動", "お買い物", "娯楽・サービス"]


class ExpenseCreate(BaseModel):
    amount: int = Field(ge=1, strict=True)
    category: ExpenseCategory
    expense_date: date
    memo: str | None = None
