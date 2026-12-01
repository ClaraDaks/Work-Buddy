# Work Buddy

Work Buddy is an AI-powered workplace companion that helps employees share how they are feeling and gives managers useful insight from anonymous feedback. The project combines a polished React frontend, a Python backend, conversational AI, voice transcription, and analytics into one cohesive demo experience.

<img width="3804" height="1910" alt="image" src="https://github.com/user-attachments/assets/c028b5f1-59f1-4fd2-96f6-a8ff4e21470d" />
<img width="1545" height="767" alt="image" src="https://github.com/user-attachments/assets/fe906993-4155-4dfc-a580-bf9d5f3c0af2" />
<img width="3804" height="1898" alt="image" src="https://github.com/user-attachments/assets/52ba79a2-ade0-40a1-8245-7e1e72ef4373" />

## Why this project stands out

This project is designed to feel like a real product rather than a toy demo. It brings together:

- A modern, interactive frontend experience
- Backend APIs for chat, transcription, and summary generation
- AI integrations with Google Gemini and ElevenLabs
- MongoDB-backed analytics for employee feedback and engagement signals
- A clear business story around employee well-being and manager visibility

## What the app does

Work Buddy gives users a simple but thoughtful experience:

- Employees can chat with a supportive virtual buddy
- The app supports quick replies and conversational check-ins
- Voice input can be transcribed into text for follow-up conversation
- Managers can view summaries and recommended actions based on team feedback
- Engagement signals such as paper-ball throws are captured and surfaced as context for stress or frustration

## Tech stack

- Frontend: React, TypeScript, Vite
- Backend: Python, MongoDB, HTTP server APIs
- AI services: Google Gemini for chat and summary generation, ElevenLabs for speech-to-text
- Environment/config: dotenv, environment variables for API keys and service configuration

## Architecture at a glance

- Frontend: a React app with the chat experience, login flow, office environment, and manager dashboard
- Backend: a Python server exposing endpoints for chat, transcription, summaries, health checks, and throw events
- Data layer: MongoDB collections for messages, summaries, and throw activity

## Key features

1. Conversational AI support for employee check-ins
2. Voice-to-text transcription for spoken feedback
3. AI-generated summaries with structured insights and action recommendations
4. Manager-facing analytics for team mood and engagement
5. Session-based tracking for conversations and feedback history

## Local setup

### 1. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # On Windows use .venv\Scripts\activate
pip install -r requirements.txt
```

Start the backend:

```bash
python main.py
```

### 2. Frontend

```bash
cd frontend/work-buddy
npm install
npm run dev
```

### 3. Environment variables

Create a local environment file or export these variables before running the app:

```bash
GEMINI_API_KEY=your_google_gemini_key
ELEVENLABS_API_KEY=your_elevenlabs_key
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=work-buddy
WORK_BUDDY_HOST=127.0.0.1
WORK_BUDDY_PORT=8000
VITE_API_URL=http://localhost:8000
```

## Project structure

- backend/main.py — Python API server and AI integrations
- frontend/work-buddy/src/components — UI components for chat, login, dashboard, and office scene
- frontend/work-buddy/src/App.tsx — main application flow and state management

## Why this is recruiter-friendly

This project demonstrates a strong full-stack profile:

- End-to-end product thinking from UI to backend to AI
- Practical integration of LLMs into a user-facing flow
- Clear evidence of API design, state management, and data persistence
- A compelling use case that shows business impact and user empathy

## Possible next steps

- Add authentication and role-based access control
- Improve analytics dashboards and visualization
- Add deployment and containerization for production readiness
- Expand the agent experience with stronger memory and personalization
