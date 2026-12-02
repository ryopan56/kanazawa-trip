from pydantic import BaseModel, field_validator, model_validator
from datetime import datetime, timezone
from typing import Literal


class ActivityCreate(BaseModel):
    place_id: int | None = None
    name: str
    category: Literal[
        "グルメ", "ショッピング", "歴史", "文化", "自然", "宿泊", "その他"
    ]
    start_datetime: datetime
    end_datetime: datetime | None = None
    memo: str | None = None

    @field_validator("name", "category", mode="before")
    @classmethod
    def reject_empty_string(cls, value):
        if value == "":
            raise ValueError("This field may not be empty string")
        return value

    @field_validator("start_datetime", "end_datetime", mode="after")
    @classmethod
    def normalize_datetime(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return value
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("No timezone")
        return value.astimezone(timezone.utc)

    @model_validator(mode="after")
    def validate_period(self):
        if self.end_datetime is not None and self.start_datetime > self.end_datetime:
            raise ValueError("予定終了日時は予定開始日時以降にしてください")
        return self
