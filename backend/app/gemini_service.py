import os
import base64
from typing import List, Dict, Any
from google import genai
from google.genai import types
from PIL import Image
import json
import re

from .ml_model import DISEASE_INFO, CLASSES

def get_gemini_client(api_key: str = ""):
    key = api_key or os.environ.get("GEMINI_API_KEY", "")
    if not key:
        return None
    try:
        client = genai.Client(api_key=key)
        return client
    except Exception as e:
        print(f"Error initializing GenAI Client: {e}")
        return None

def analyze_skin_image_with_gemini(image_path: str, animal_type: str = "Cow", api_key: str = "") -> Dict[str, Any]:
    """
    Utilizes Gemini 2.5 Flash multimodal capability to classify cow skin disease (Lumpy Skin vs Healthy).
    """
    client = get_gemini_client(api_key)
    if not client:
        return None

    try:
        with open(image_path, "rb") as img_file:
            image_data = img_file.read()
            
        mime_type = "image/jpeg"
        if image_path.lower().endswith(".png"):
            mime_type = "image/png"
            
        prompt = f"""
        You are an expert veterinary dermatologist. Analyze this image of a cow's skin.
        Diagnose if the animal has Lumpy Skin Disease (LSD), or if it has Healthy Skin:
        1. Lumpy Skin Disease - Cattle specific viral disease causing skin nodules/lumps.
        2. Healthy Skin - Normal skin texture, smooth, no lesions or nodules.
        
        Provide the response in raw JSON format (without markdown code blocks, just raw JSON text) with these keys:
        - "disease_name": (Must be exactly one of: "Lumpy Skin Disease", "Healthy Skin")
        - "confidence": (A float percentage between 0 and 100 based on your diagnosis confidence)
        - "description": (A brief 3-sentence description of the disease/health status visible in the image)
        - "treatment": (A step-by-step markdown formatted bullet list of immediate isolation, vector control, hygiene, or preventive actions)
        - "danger_level": (One of: "Low", "Medium", "High")
        - "key_features": (A comma-separated string of the most prominent visual features observed, e.g. "Skin nodules, Swelling, Lesions" or "Smooth texture, Normal hair coat")
        """
        
        image_part = types.Part.from_bytes(
            data=image_data,
            mime_type=mime_type
        )
        
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[image_part, prompt],
            config=types.GenerateContentConfig(
                response_mime_type="application/json"
            )
        )
        
        result = json.loads(response.text.strip())
        if result.get("disease_name") in CLASSES:
            return {
                "disease_name": result["disease_name"],
                "confidence": float(result.get("confidence", 85.0)),
                "description": result.get("description", ""),
                "treatment": result.get("treatment", ""),
                "danger_level": result.get("danger_level", "Medium"),
                "key_features": result.get("key_features", "Skin nodules, Swelling, Lesions" if result["disease_name"] == "Lumpy Skin Disease" else "Normal skin texture, Smooth hair coat")
            }
        else:
            name = result.get("disease_name", "").lower()
            if "lumpy" in name or "lsd" in name:
                result["disease_name"] = "Lumpy Skin Disease"
            else:
                result["disease_name"] = "Healthy Skin"
            
            if "key_features" not in result:
                result["key_features"] = "Skin nodules, Swelling, Lesions" if result["disease_name"] == "Lumpy Skin Disease" else "Normal skin texture, Smooth hair coat"
            return result
            
    except Exception as e:
        print(f"Gemini analysis failed: {e}. Falling back to offline PyTorch model.")
        return None

def chat_with_gemini(user_message: str, history: List[Dict[str, str]], api_key: str = "") -> str:
    client = get_gemini_client(api_key)
    if client:
        try:
            contents = []
            for h in history[-10:]:
                role = "user" if h["sender"] == "user" else "model"
                contents.append(
                    types.Content(
                        role=role,
                        parts=[types.Part.from_text(text=h["message"])]
                    )
                )
            
            contents.append(
                types.Content(
                    role="user",
                    parts=[types.Part.from_text(text=user_message)]
                )
            )
            
            system_instruction = """
            You are "SkinVet AI", a professional veterinary assistant specializing in bovine (cattle/cows) skin health, particularly Lumpy Skin Disease.
            Your role is to guide farmers with diagnostic support, vector control (flies, ticks, mosquitoes), vaccination recommendations, treatment advice, and dosage guidelines (e.g. anti-inflammatories, antiseptic wound sprays).
            Always use professional, encouraging, and clear markdown. Always append a reminder that for critical medications (like systemic antibiotic prescriptions), they should consult their local licensed vet.
            """
            
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=0.7
                )
            )
            return response.text
        except Exception as e:
            print(f"Gemini Chat failed: {e}. Falling back to offline helper.")

    # --- Offline Rules-Based Veterinary Chatbot Assistant ---
    msg = user_message.lower()
    
    if "lumpy" in msg or "lsd" in msg or "disease" in msg or "symptom" in msg:
        info = DISEASE_INFO["Lumpy Skin Disease"]
        return f"""### 🐄 Offline Info: Lumpy Skin Disease (LSD)

**Description:** {info['description']}

**Immediate Action & Treatments:**
{info['treatment']}

*⚠️ NOTE: To enable fully conversational, state-of-the-art Generative AI capabilities, please configure a Gemini API key in Settings.*"""

    elif "healthy" in msg or "prevent" in msg or "vaccine" in msg:
        info = DISEASE_INFO["Healthy Skin"]
        return f"""### 🐄 Offline Info: Preventive Herd Care & Skin Health

**General Health Guidelines:**
{info['treatment']}

*⚠️ NOTE: To enable fully conversational, state-of-the-art Generative AI capabilities, please configure a Gemini API key in Settings.*"""

    elif any(kw in msg for kw in ["dose", "dosage", "medicine", "injection", "treatment", "cure"]):
        return """### 💊 Veterinary Medicine & Dosage Guide for Cows (Offline Mode)

For cow skin conditions (specifically Lumpy Skin Disease):
1. **Secondary Infection Control**: Injectable broad-spectrum antibiotics (e.g., Long-acting Oxytetracycline 20% or Penicillin/Streptomycin) are commonly prescribed by veterinarians to treat secondary skin infections.
   - *Oxytetracycline 20% LA*: Typically **1 ml per 10 kg body weight** intramuscularly (I.M.).
2. **Anti-inflammatory / Pain Reliever**: Flunixin Meglumine or Meloxicam to reduce fever and skin nodule swelling.
   - *Meloxicam (20 mg/ml)*: Typically **2.5 ml per 100 kg body weight** subcutaneously (S.C.) or intravenously (I.V.).
3. **Topical Antiseptics**: Antiseptic wound sprays (containing Gentian Violet or Oxytetracycline spray) should be applied daily on ruptured skin nodules to prevent fly strikes and bacterial invasion.

⚠️ **WARNING**: Dosage amounts vary significantly by age, weight, and breed. Under-dosing leads to treatment failure, and over-dosing can cause toxicity. Always consult a local licensed veterinarian to perform a physical exam and confirm prescription dosages.

*To get detailed, conversational answers with AI-driven safety checks, please add a Gemini API Key in Settings.*"""

    else:
        return """### 🌾 Welcome to GenAI-SkinVet Assistant!

I am your offline cow dermatology companion. I can help answer questions about bovine skin health and Lumpy Skin Disease. 

**Common Topics You Can Ask Me About:**
- **Lumpy Skin Disease (LSD)** symptoms and management.
- **Preventative care** and vaccination schedules.
- **Medications and general dosages** (e.g. Meloxicam, Oxytetracycline).

*💡 Tip: For real-time diagnostic synthesis, feeding charts, and professional diagnostic review, please enter a **Google Gemini API Key** in the **Settings** panel.*"""
