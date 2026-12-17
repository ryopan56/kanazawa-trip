from pydantic import BaseModel, Field, field_validator
from datetime import date
from typing import Literal

ExpenseCategory = Literal["飲食", "宿泊", "移動", "お買い物", "娯楽・サービス"]


class ExpenseCreate(BaseModel):
    amount: int = Field(ge=1, strict=True)
    category: ExpenseCategory
    expense_date: date
    memo: str | None = None


class ExpenseUpdate(BaseModel):
    amount: int | None = Field(None, ge=1, strict=True)
    category: ExpenseCategory | None = None
    expense_date: date | None = None
    memo: str | None = None

    @field_validator("amount", "category", "expense_date", mode="before")
    @classmethod
    def reject_null_and_empty_string(cls, value):
        if value is None:
            raise ValueError("This field may not be null")

        if value == "":
            raise ValueError("This field may not be empty string")

        return value
