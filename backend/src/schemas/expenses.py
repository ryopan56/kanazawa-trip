from pydantic import BaseModel
from datetime import date
from typing import Literal

ExpenseCategory = Literal["飲食", "宿泊", "移動", "お買い物", "娯楽・サービス"]
