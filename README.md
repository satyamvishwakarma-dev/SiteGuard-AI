# SiteGuard AI

> **Hackathon project · Demonstration prototype**

SiteGuard AI is a local-first construction-site safety command center. It brings camera-based hazard awareness, anonymous worker tracking, safety alerts, compliance references, and site analytics into one dashboard.

This project was built for a hackathon and is intended for demonstration and experimentation. It is **not a certified safety system** and must not be used as the sole basis for real-world safety decisions.

## Hackathon details

| | |
|---|---|
| Hackathon / event | _Add event name_ |
| Track / challenge | _Add track or challenge_ |
| Project | SiteGuard AI |
| Team | Team Shadow Apex |
| Demo date | _Add date_ |
| Demo link | _Add link, if available_ |
| Repository | _Add repository or project link, if needed_ |

### Team members

| Name | Role / contribution | Link |
|---|---|---|
| Satyam Vishwakarma | Lead Developer | [satyamvishwakarma-dev](https://github.com/satyamvishwakarma-dev) |
| Aaradhaya Veer Singh | Front-End Developer | [aaradhyaveersingh03-innovate](https://github.com/aaradhyaveersingh03-innovate) |
| Manjesh Kumar | UI/UX Designer | [manjeshkumarji0909-rgb](https://github.com/manjeshkumarji0909-rgb) |
| Akashara Singh | Product Lead | - |

## What the demo shows

- **Site overview and digital twin:** a dashboard with site metrics, zones, anonymous worker identifiers, and configurable crane-risk demonstrations.
- **Camera monitoring:** camera feeds, construction-video uploads, and a night-vision enhancement toggle.
- **Safety alerts:** a shared alert workflow for camera events and simulated site scenarios.
- **Compliance assistant:** retrieval-assisted answers referencing the included BOCW and OSHA rulebooks.
- **Voice and hazard reporting:** spoken alerts and review of worker-submitted hazard reports.
- **Analytics and reports:** team-level safety metrics and a generated PDF report.

The backend is built with FastAPI and SQLite. The frontend is a static HTML/CSS/JavaScript application. The backend also uses OpenCV and YOLO for its vision pipeline, WebSockets for live events, and a retrieval pipeline for compliance references.

## Run the demo on Windows

1. Install Python and ensure `python` is available in PowerShell or Command Prompt.
2. From the project folder, run `start_demo.bat` (or `start_demo.ps1`).
3. On first run, the launcher creates a virtual environment and installs the backend dependencies. It starts the services and opens the dashboard.

Open these URLs if they do not open automatically:

- Dashboard: <http://localhost:5173>
- Backend API documentation: <http://localhost:8000/docs>

### Run manually

From the project folder, start the backend in one terminal:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python scripts\seed_demo_data.py
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In a second terminal, start the frontend:

```powershell
cd frontend
python -m http.server 5173
```

Then visit <http://localhost:5173>. The backend also seeds demo data when it starts with an empty database.

## Suggested demo flow

1. Start on **Overview** and introduce the site dashboard and digital twin.
2. Trigger the test breach, then demonstrate the safe step-back and hydration nudge.
3. Open **Cameras** to show the feeds and night-vision toggle.
4. Open **Alerts** to try the compliance assistant, voice alert, and hazard verification.
5. Finish on **Analytics** and generate the daily PDF report.

For the detailed stage script and upload walkthrough, see [DEMO_GUIDE.md](DEMO_GUIDE.md).

## Important demo limitations

- The included `yolov8n.pt` model is a general object detector. It **cannot verify hard hats, vests, or harnesses**. The demo guide explains how the interface labels this as unverified and how custom safety-trained weights can be configured.
- Computer-vision results can be incomplete or incorrect. Treat alerts as prompts for human review, not confirmed incidents or compliance findings.
- The default configuration uses a mock LLM provider; optional integrations may require separate local services or credentials.
- Use only video and site data you are authorized to process. The demo is designed around anonymous worker identifiers, but uploaded media may itself contain identifying information.

## Project structure

```text
backend/       FastAPI app, vision and compliance services, demo data
frontend/      Dashboard UI and static assets
DEMO_GUIDE.md  Detailed demo walkthrough and stage pitch
start_demo.bat Windows launcher
start_demo.ps1 PowerShell launcher
```

## Credits and project notes

- **Team:** Team Shadow Apex
- **Built at:** _Add hackathon / event_
- **Acknowledgements:** _Add mentors, organizers, datasets, or other credits_
- **License:** _Add license information_
