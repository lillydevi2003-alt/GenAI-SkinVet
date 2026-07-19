import os
import shutil
import uuid
from typing import List, Optional
from fastapi import FastAPI, Depends, HTTPException, status, Form, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from sqlalchemy import func

from . import models, schemas, crud, config, ml_model, gemini_service
from .database import engine, get_db, SessionLocal

# Create DB tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="GenAI-SkinVet API",
    description="Backend API for Livestock Skin Disease Diagnosis and Veterinary Chatbot",
    version="1.0.0"
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded images statically
app.mount("/uploads", StaticFiles(directory=config.UPLOAD_DIR), name="uploads")

@app.get("/")
def read_root():
    return {"message": "GenAI-SkinVet API is running successfully."}

# --- Settings Endpoints ---
@app.get("/api/settings")
def get_settings(db: Session = Depends(get_db)):
    settings_list = crud.get_all_settings(db)
    # Convert list of settings to key-value dict
    settings_dict = {s.key: s.value for s in settings_list}
    # Ensure api key exists in dict
    if "gemini_api_key" not in settings_dict:
        settings_dict["gemini_api_key"] = os.environ.get("GEMINI_API_KEY", "")
    return settings_dict

@app.post("/api/settings")
def update_setting(key: str, value: str, db: Session = Depends(get_db)):
    crud.set_setting(db, key, value)
    if key == "gemini_api_key":
        # Update OS env dynamically too for current run
        os.environ["GEMINI_API_KEY"] = value
    return {"status": "success", "message": f"Setting '{key}' updated successfully."}


# --- Diagnostic Endpoints ---
@app.post("/api/predict", response_model=schemas.DiagnosisRecordResponse)
async def predict_disease(
    animal_type: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    # Validate file extension
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".jpg", ".jpeg", ".png"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image type. Only JPG, JPEG, and PNG are supported."
        )
        
    # Generate unique filename to avoid collision
    unique_filename = f"{uuid.uuid4()}{ext}"
    file_path = config.UPLOAD_DIR / unique_filename
    
    # Save the file locally
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save image: {e}"
        )
        
    # Relative path for serving statically
    relative_image_path = f"/uploads/{unique_filename}"
    
    # Retrieve Gemini API Key from database or system env
    api_key_setting = crud.get_setting(db, "gemini_api_key")
    api_key = api_key_setting if api_key_setting is not None else os.environ.get("GEMINI_API_KEY", "")
    
    prediction_result = None
    
    # Try Gemini API multimodal prediction first (if API Key is configured)
    if api_key:
        print("Attempting Gemini multimodal skin disease analysis...")
        prediction_result = gemini_service.analyze_skin_image_with_gemini(
            str(file_path), animal_type, api_key
        )
        
    # Fallback to local PyTorch Deep Learning model
    if not prediction_result:
        print("Using local PyTorch CNN model for skin disease analysis...")
        prediction_result = ml_model.predict_skin_disease(str(file_path), animal_type)
        
    # Prepare record creation schema
    record_in = schemas.DiagnosisRecordCreate(
        animal_type=animal_type,
        disease_name=prediction_result["disease_name"],
        confidence=prediction_result["confidence"],
        image_path=relative_image_path,
        key_features=prediction_result.get("key_features", ""),
        recommendation=f"### Description\n{prediction_result['description']}\n\n### Danger Level: **{prediction_result['danger_level']}**\n\n### Recommended Treatments & Actions\n{prediction_result['treatment']}"
    )
    
    # Create record in DB
    db_record = crud.create_record(db, record_in)
    return db_record

@app.get("/api/records", response_model=List[schemas.DiagnosisRecordResponse])
def get_records(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    return crud.get_records(db, skip=skip, limit=limit)

@app.delete("/api/records/{record_id}")
def delete_record(record_id: int, db: Session = Depends(get_db)):
    record = crud.get_record(db, record_id)
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
        
    # Optionally delete image file from disk
    if record.image_path:
        filename = os.path.basename(record.image_path)
        disk_path = config.UPLOAD_DIR / filename
        if disk_path.exists():
            try:
                os.remove(disk_path)
            except Exception as e:
                print(f"Failed to remove file from disk: {e}")
                
    success = crud.delete_record(db, record_id)
    return {"status": "success" if success else "failed", "message": "Record deleted"}


# --- Chat Endpoints ---
@app.get("/api/chat/history", response_model=List[schemas.ChatMessageResponse])
def get_chat_history(db: Session = Depends(get_db)):
    return crud.get_chat_messages(db)

@app.post("/api/chat", response_model=schemas.ChatMessageResponse)
def post_chat_message(chat_req: schemas.ChatRequest, db: Session = Depends(get_db)):
    # 1. Save user message in DB
    user_msg_in = schemas.ChatMessageCreate(sender="user", message=chat_req.message)
    crud.create_chat_message(db, user_msg_in)
    
    # 2. Get API key
    api_key_setting = crud.get_setting(db, "gemini_api_key")
    api_key = api_key_setting if api_key_setting is not None else os.environ.get("GEMINI_API_KEY", "")
    
    # 3. Compile history from DB
    db_history = crud.get_chat_messages(db, limit=20)
    chat_history_list = []
    # Exclude the user's latest message we just saved, since we pass it separately
    for h in db_history[:-1]:
        chat_history_list.append({"sender": h.sender, "message": h.message})
        
    # 4. Generate AI response
    ai_response = gemini_service.chat_with_gemini(
        user_message=chat_req.message,
        history=chat_history_list,
        api_key=api_key
    )
    
    # 5. Save assistant reply in DB
    ai_msg_in = schemas.ChatMessageCreate(sender="assistant", message=ai_response)
    db_response = crud.create_chat_message(db, ai_msg_in)
    
    return db_response

@app.delete("/api/chat/history")
def clear_chat_history(db: Session = Depends(get_db)):
    crud.clear_chat_history(db)
    # Add a welcoming starting bot message
    welcome_msg = schemas.ChatMessageCreate(
        sender="assistant",
        message="### Welcome to GenAI-SkinVet Assistant!\nI can help answer questions about bovine and caprine skin health. How can I assist you today?"
    )
    crud.create_chat_message(db, welcome_msg)
    return {"status": "success", "message": "Chat history cleared"}


# --- Analytics/Dashboard Stats Endpoints ---
@app.get("/api/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    # Total cases
    total_cases = db.query(models.DiagnosisRecord).count()
    
    # Lumpy vs Healthy cases
    lumpy_cases = db.query(models.DiagnosisRecord).filter(models.DiagnosisRecord.disease_name == "Lumpy Skin Disease").count()
    healthy_cases = db.query(models.DiagnosisRecord).filter(models.DiagnosisRecord.disease_name == "Healthy Skin").count()
    
    # Count per disease
    disease_counts = db.query(
        models.DiagnosisRecord.disease_name, 
        func.count(models.DiagnosisRecord.id)
    ).group_by(models.DiagnosisRecord.disease_name).all()
    
    disease_distribution = {name: count for name, count in disease_counts}
    # Ensure all classes exist in distribution
    for cls in ml_model.CLASSES:
        if cls not in disease_distribution:
            disease_distribution[cls] = 0
            
    # Recent diagnoses
    recent_records = db.query(models.DiagnosisRecord).order_by(models.DiagnosisRecord.created_at.desc()).limit(5).all()
    recent_cases = [
        {
            "id": r.id,
            "animal_type": r.animal_type,
            "disease_name": r.disease_name,
            "confidence": r.confidence,
            "created_at": r.created_at
        } for r in recent_records
    ]
    
    # Average confidence
    avg_confidence = db.query(func.avg(models.DiagnosisRecord.confidence)).scalar() or 0.0
    
    return {
        "total_cases": total_cases,
        "lumpy_cases": lumpy_cases,
        "healthy_cases": healthy_cases,
        "disease_distribution": disease_distribution,
        "average_confidence": round(avg_confidence, 2),
        "recent_cases": recent_cases
    }

# Create an empty index file in static uploads to avoid folder browsing issues
@app.on_event("startup")
def setup_default_db_entries():
    db = SessionLocal()
    try:
        # Create a welcome message in chat history if empty
        if db.query(models.ChatMessage).count() == 0:
            welcome_msg = models.ChatMessage(
                sender="assistant",
                message="### Welcome to GenAI-SkinVet Assistant!\nI can help answer questions about bovine skin health and Lumpy Skin Disease. How can I assist you today?"
            )
            db.add(welcome_msg)
            db.commit()
    finally:
        db.close()
