from pydantic import BaseModel, field_validator, model_validator
from datetime import datetime, timezone
from typing import Literal


ActivityCategory = Literal[
    "グルメ", "ショッピング", "歴史", "文化", "自然", "宿泊", "その他"
]


class ActivityCreate(BaseModel):
    place_id: int | None = None
    name: str
    category: ActivityCategory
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


class ActivityUpdate(BaseModel):
    place_id: int | None = None
    name: str | None = None
    category: ActivityCategory | None = None
    start_datetime: datetime | None = None
    end_datetime: datetime | None = None
    memo: str | None = None

    @field_validator("name", "category", "start_datetime", mode="before")
    @classmethod
    def reject_null_and_empty_string(cls, value):
        if value is None:
            raise ValueError("This field may not be null")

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
        date_fields = {"start_datetime", "end_datetime"}
        provided_date_fields = self.model_fields_set & date_fields

        if provided_date_fields and provided_date_fields != date_fields:
            raise ValueError(
                "予定期間を変更する場合は開始日時と終了日時の両方を指定して下さい"
            )

        if provided_date_fields == date_fields:
            if (
                self.end_datetime is not None
                and self.start_datetime > self.end_datetime
            ):
                raise ValueError("予定終了日時は予定開始日時以降にして下さい")

        return self
