# SiteGuard AI — Full-Stack Setup & 3-Minute Stage Pitch Guide
**Team Shadow Apex** • Local-First Dual-Lane Construction Safety Command Center

---

## 1. One-Click Windows Launch
1. Extract `SiteGuard_AI_Complete.zip` so you have the `SiteGuard_AI/` folder.
2. Double-click **`start_demo.bat`** (or right-click **`start_demo.ps1`** → *Run with PowerShell*).
3. The launcher automatically:
   - Creates `backend/.venv` and installs `requirements.txt` (first run only).
   - Copies `.env.example` → `.env` (`DEMO_MODE=true`, `LLM_PROVIDER=mock` — zero paid API keys required).
   - Seeds `backend/siteguard.db` via `scripts/seed_demo_data.py` if missing.
   - Starts FastAPI on `http://localhost:8000` (Swagger UI at `http://localhost:8000/docs`) and the frontend on `http://localhost:5173`.

### Manual Launch (Windows / WSL / Linux)
```bash
# Terminal 1 — Backend
cd SiteGuard_AI/backend
python -m venv .venv && .venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python scripts/seed_demo_data.py
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2 — Frontend
cd SiteGuard_AI/frontend
python -m http.server 5173
```

---

## 2. Dual-Lane Architecture Overview
- **Fast Lane (< 2s):** Background OpenCV + YOLOv8 camera worker threads (`vision_pipeline.py`) read RTSP/webcam/video or synthetic `DEMO_MODE` frames, apply **CLAHE + gamma night-vision enhancement**, track workers with a **Zero-PII centroid/IoU tracker** (`W-01`..`W-99` only — no faces or names ever stored), map normalized coordinates to the **2D Digital Twin** (`Zone 04 Crane 3` with `15m` danger & `30m` caution rings), synthesize offline TTS alerts (`pyttsx3` → `gTTS` → WAV chime), and broadcast real-time events over `WS /ws/events`.
- **Smart Lane (Async):** Background RAG worker (`rag_engine.py`) indexes **BOCW Act, 1996** and **OSHA 1926** rulebooks in ChromaDB (`all-MiniLM-L6-v2` with instant offline lexical fallback), attaches exact legal clauses to alerts via a provider-agnostic LLM wrapper (`mock` default, `ollama` optional), and pushes `alert_updated` over WebSockets.

## 3. Analyze an Uploaded Construction Video
1. Open **Cameras** and choose **Upload construction video**. MP4, MOV, AVI, MKV, WebM, and M4V files up to 500 MB are accepted.
2. The backend stores the clip under `backend/data/uploads/`, adds it as a camera, loops the clip in the processed MJPEG feed, and writes detected safety events to the same Alerts, Analytics, WebSocket, and compliance-RAG pipeline as other backend alerts. Open **Overview** to see the newest active uploaded video in place of the 2D map, or use **Cameras** to see each processed feed. Worker boxes and the detected worker count are drawn directly on the video.
3. The default `yolov8n.pt` model recognizes general objects and cannot verify hard hats, vests, or harnesses. With that model, worker boxes are amber and marked **PPE UNVERIFIED**; SiteGuard raises a clearly worded supervisor-review alert when it sees a worker and does not claim a PPE violation. A model with supported safety labels colors workers green when no supported hazard is detected and red/amber when it detects danger/warning labels. For automatic safety alerts, set `YOLO_MODEL` in `backend/.env` to local weights trained with labels such as `no_helmet`, `no_vest`, `no_harness`, `fall`, `fire`, or `smoke`, then restart the backend. Supported label names are listed in `backend/app/services/vision_pipeline.py`.

## 4. 3-Minute Stage Pitch Script (Mapped to Exact UI Clicks)

---

### 0:00 – 0:40 | Zero-PII Command Overview (`Overview` tab)
- **Say:** *"Construction sites suffer from reactive safety audits and intrusive surveillance. SiteGuard AI turns existing CCTV into a local-first, Zero-PII safety command center running with zero paid API keys."*
- **Show:** Point to the top-right **`FastAPI live`** pill, the **Team Safety Score (`94%`)**, and the **2D Digital Twin (`Zone 04 Crane 3`)** showing anonymous tags (`W-01`–`W-06`) moving around the **`15m DANGER`** and **`30m CAUTION`** crane rings.

### 0:40 – 1:25 | Fast Lane (< 2s) Breach & Positive Nudge (`Overview` tab)
- **Click:** **`Trigger Test Breach`** below the Digital Twin map.
- **Show:** Worker `W-04` crosses inside the `15m` Crane 3 ring → radar pulses red, `Near-miss risk: high` lights up, a 3.4s TTC near-miss + critical alert broadcasts via WebSocket, and a **Hindi PA warning** plays automatically.
- **Click:** **`Simulate Safe Step-Back`** → `W-04` clears the `30m` ring and risk drops to `low`.
- **Click:** **`Send Hydration Nudge`** → dispatches a positive heat-stress break nudge (Heat Index 31°C) logged to the live feed.

### 1:25 – 2:00 | Multi-Camera Vision & CLAHE Night Mode (`Cameras` tab)
- **Click:** **`Cameras`** tab to show the 4 live MJPEG streams (`/api/stream/{id}`).
- **Click:** Toggle **`Night vision`** ON → triggers `PATCH /api/cameras/{id}` (`night_mode: true`), activating real-time OpenCV CLAHE + gamma night enhancement on the streams.

### 2:00 – 2:40 | Smart Lane Legal RAG & Crowd Hazards (`Alerts` tab)
- **Click:** **`Alerts`** tab.
- **Click:** Expand **`Why this rule?`** on Alert #1 to show the auto-attached `BOCW Central Rules, 1998 • Rule 42` clause.
- **Type & Click:** In **Rule-Aware AI Assistant (RAG)**, type `"What harness rule applies above 2 meters?"` and click **`Ask AI`** → shows synthesized compliance answer + BOCW/OSHA citations from `POST /api/rules/ask`.
- **Click:** **`Broadcast voice alert`** (with `Hindi` selected) to play regional PA audio, then click **`Verify`** on an anonymous worker field report (`POST /api/hazards/{id}/verify`).

### 2:40 – 3:00 | Zero-PII Leaderboard & Statutory PDF (`Analytics` tab)
- **Click:** **`Analytics`** tab → show the **Anonymous Team Leaderboard** (`Zone 04 Structural Crew — 96.4%, 18-day streak`) and 7-day near-miss reduction trend.
- **Click:** **`Daily report`** (top-right) → **`Print / save as PDF`** → calls `POST /api/reports/generate` and downloads a real **ReportLab statutory compliance audit PDF**.
