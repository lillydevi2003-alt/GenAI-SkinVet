from sqlalchemy.orm import Session
from . import models, schemas

# --- Diagnosis Records CRUD ---
def get_record(db: Session, record_id: int):
    return db.query(models.DiagnosisRecord).filter(models.DiagnosisRecord.id == record_id).first()

def get_records(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.DiagnosisRecord).order_by(models.DiagnosisRecord.created_at.desc()).offset(skip).limit(limit).all()

def create_record(db: Session, record: schemas.DiagnosisRecordCreate):
    db_record = models.DiagnosisRecord(
        animal_type=record.animal_type,
        disease_name=record.disease_name,
        confidence=record.confidence,
        image_path=record.image_path,
        key_features=record.key_features,
        recommendation=record.recommendation
    )
    db.add(db_record)
    db.commit()
    db.refresh(db_record)
    return db_record

def delete_record(db: Session, record_id: int):
    db_record = db.query(models.DiagnosisRecord).filter(models.DiagnosisRecord.id == record_id).first()
    if db_record:
        db.delete(db_record)
        db.commit()
        return True
    return False

# --- Chat Messages CRUD ---
def get_chat_messages(db: Session, limit: int = 50):
    return db.query(models.ChatMessage).order_by(models.ChatMessage.created_at.asc()).limit(limit).all()

def create_chat_message(db: Session, message: schemas.ChatMessageCreate):
    db_msg = models.ChatMessage(sender=message.sender, message=message.message)
    db.add(db_msg)
    db.commit()
    db.refresh(db_msg)
    return db_msg

def clear_chat_history(db: Session):
    db.query(models.ChatMessage).delete()
    db.commit()
    return True

# --- Settings CRUD ---
def get_setting(db: Session, key: str) -> str:
    db_setting = db.query(models.Setting).filter(models.Setting.key == key).first()
    return db_setting.value if db_setting else None

def set_setting(db: Session, key: str, value: str):
    db_setting = db.query(models.Setting).filter(models.Setting.key == key).first()
    if db_setting:
        db_setting.value = value
    else:
        db_setting = models.Setting(key=key, value=value)
        db.add(db_setting)
    db.commit()
    db.refresh(db_setting)
    return db_setting

def get_all_settings(db: Session):
    return db.query(models.Setting).all()
