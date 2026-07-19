from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List

# --- Diagnosis Record Schemas ---
class DiagnosisRecordBase(BaseModel):
    animal_type: str
    disease_name: str
    confidence: float
    image_path: Optional[str] = None
    key_features: Optional[str] = None
    recommendation: Optional[str] = None

class DiagnosisRecordCreate(DiagnosisRecordBase):
    pass

class DiagnosisRecordResponse(DiagnosisRecordBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# --- Chat Message Schemas ---
class ChatMessageBase(BaseModel):
    sender: str  # "user" or "assistant"
    message: str

class ChatMessageCreate(ChatMessageBase):
    pass

class ChatMessageResponse(ChatMessageBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

class ChatRequest(BaseModel):
    message: str
    history: Optional[List[ChatMessageBase]] = None
    image_path: Optional[str] = None # Optional image path for multimodal query

# --- Settings Schemas ---
class SettingBase(BaseModel):
    key: str
    value: str

class SettingUpdate(BaseModel):
    value: str

class SettingResponse(SettingBase):
    id: int

    class Config:
        from_attributes = True
