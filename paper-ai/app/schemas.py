from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class MasterBase(BaseModel):
    name: str
    employee_id: str
    phone: Optional[str] = None
    experience_years: Optional[int] = 0


class MasterCreate(MasterBase):
    pass


class MasterUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    experience_years: Optional[int] = None
    is_active: Optional[bool] = None


class Master(MasterBase):
    id: int
    avatar: Optional[str] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class PaperRecordBase(BaseModel):
    master_id: int


class PaperRecordCreate(PaperRecordBase):
    pass


class PaperRecord(BaseModel):
    id: int
    master_id: int
    image_path: str
    thickness_uniformity: Optional[float] = None
    viscosity_score: Optional[float] = None
    water_flow_score: Optional[float] = None
    overall_score: Optional[float] = None
    is_qualified: Optional[bool] = None
    analysis_result: Optional[str] = None
    created_at: datetime
    master: Optional[Master] = None

    class Config:
        from_attributes = True


class DailyStats(BaseModel):
    date: str
    total_count: int
    qualified_count: int
    pass_rate: float
    avg_score: float


class MasterStats(BaseModel):
    master_id: int
    master_name: str
    total_count: int
    qualified_count: int
    pass_rate: float
    avg_score: float
    today_count: int
    today_qualified: int
    today_pass_rate: float


class LoginRequest(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str


class UserBase(BaseModel):
    username: str


class UserCreate(UserBase):
    password: str


class User(UserBase):
    id: int
    role: str
    created_at: datetime

    class Config:
        from_attributes = True


class SystemSettingBase(BaseModel):
    key: str
    value: Optional[str] = None
    description: Optional[str] = None


class SystemSetting(SystemSettingBase):
    id: int
    updated_at: datetime

    class Config:
        from_attributes = True


class SystemSettingUpdate(BaseModel):
    value: str


class FeedRecordBase(BaseModel):
    triggered_by: Optional[str] = "auto"
    trigger_reason: Optional[str] = None


class FeedRecord(FeedRecordBase):
    id: int
    success: bool
    message: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class AutoFeedStatus(BaseModel):
    enabled: bool
    consecutive_thin_count: int
    thickness_threshold: float
    last_feed_time: Optional[datetime] = None
    last_feed_success: Optional[bool] = None
