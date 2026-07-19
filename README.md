# GenAI-SkinVet

**An Intelligent Deep Learning and Generative AI Framework for Cow and Goat Skin Disease Detection and Veterinary Assistance**

GenAI-SkinVet is a professional dual-framework application designed for livestock diagnostic support. It integrates a local PyTorch Deep Learning Classifier (for offline prediction) with the Google Gemini API (for advanced multimodal veterinary diagnosis and chatbot synthesis).

---

## Key Features

1. **Intelligent Skin Diagnosis**:
   - Classifies cow and goat skin conditions: **Lumpy Skin Disease (LSD)**, **Ringworm**, **Mange / Scabies**, **Orf / Contagious Ecthyma**, and **Healthy Skin**.
   - Dual-engine prediction: Local PyTorch Convolutional Neural Network (CNN) for offline use and Gemini 2.5 Flash for online multimodal diagnosis.
   - Generates print-ready professional PDF reports containing diagnosis specs, confidence scores, danger levels, and treatment prescriptions.

2. **AI Veterinary Assistant**:
   - Interactive chat window assisting farmers and field workers with dosage regulations and preventative steps.
   - Custom-tailored prompt templates for common conditions.
   - Offline mode keyword assistant for Ivermectin dosage and livestock management.

3. **Telemetry & History Logs**:
   - Visual charts of disease cases distribution.
   - Historical records browser with search, filter, inspection, and log purging options.
   - Real-time framework telemetry monitors (API status, DB records, PyTorch state).

---

## Tech Stack
- **Frontend**: React (Vite, JS, Lucide icons, responsive glassmorphism CSS theme, PDF print-layouts)
- **Backend**: FastAPI (Python 3.10+, SQLite database with SQLAlchemy ORM, Pydantic schemas)
- **AI/ML**: PyTorch CPU-only (Convolutional Neural Network classification), Google GenAI SDK (Gemini 2.5 Flash)

---

## Quick Start (Windows Setup)

A master orchestrator batch script `run.bat` is provided to automate backend environment building and concurrent frontend+backend startup.

1. Double-click **`run.bat`** (or open PowerShell/CMD in the project folder and type `./run.bat`).
2. The script will:
   - Create a Python virtual environment (`backend/venv`).
   - Install all required Python packages (including PyTorch CPU).
   - Boot up the FastAPI Backend Gateway on `http://127.0.0.1:8000`.
   - Install the Frontend node dependencies (`frontend/node_modules`).
   - Launch the React Development Server on `http://localhost:5173`.
3. Open your browser to **`http://localhost:5173`** to access the dashboard.

*Note: On first startup, the backend automatically trains a lightweight CNN model on dummy inputs for 5 epochs and saves a `skinvet_weights.pth` file. This guarantees that local classification works out-of-the-box.*

---

## Training on Custom Datasets

If you have your own cow and goat skin disease image datasets, you can train the local PyTorch deep learning model (`SkinVetCNN`) using the training utility script:

1. Structure your dataset directory with class folders matching the targets:
   ```
   my_dataset/
     ├── Lumpy Skin Disease/
     ├── Ringworm/
     ├── Mange / Scabies/
     ├── Orf / Contagious Ecthyma/
     └── Healthy Skin/
   ```
2. Activate your virtual environment:
   ```cmd
   cd backend
   call venv\Scripts\activate
   ```
3. Run the training script:
   ```cmd
   python train.py --dataset C:\path\to\my_dataset --epochs 15 --batch_size 16 --lr 0.001
   ```
4. The script will train the neural network on CPU/GPU and overwrite `backend/app/skinvet_weights.pth` with the new weights. The FastAPI backend will load these new weights on the next request automatically.

---

## Configuration & API Credentials

To unlock the full Generative AI features:
1. Open the **Settings** tab in the application.
2. Paste your **Google Gemini API Key** (starts with `AIzaSy...`).
3. Click **Save Configuration**.
4. The system telemetry will change to "Active (Gemini 2.5 Flash)". All subsequent uploads and chat prompts will process through Gemini. Removing the key will return the framework to its local offline models.

---

## Codebase Architecture
```
c:/Users/dell/Desktop/cow project/
├── backend/
│   ├── app/
│   │   ├── config.py         # Static paths, CORS settings, credentials
│   │   ├── database.py       # SQLAlchemy engine and session providers
│   │   ├── models.py         # DB models (records, chats, settings)
│   │   ├── schemas.py        # Pydantic schema representations
│   │   ├── crud.py           # DB utility operations
│   │   ├── ml_model.py       # PyTorch CNN model definition & predictions
│   │   ├── gemini_service.py # Google GenAI SDK calls & offline fallbacks
│   │   └── main.py           # API endpoints & static folder mounts
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/       # Dashboard, Diagnosis, Assistant, History, Settings
│   │   ├── App.jsx           # Tab router logic
│   │   ├── index.css         # Modern dark glassmorphism styling
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js        # API proxies for CORS avoidance
│   └── index.html
├── run.bat                   # Orchestrated launch command
├── create_zip.py             # Packaging utility
└── README.md
```
