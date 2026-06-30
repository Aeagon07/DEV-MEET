# DevMeet AI — Intelligent Developer Collaboration Platform

Real-time video meetings with collaborative coding, an AI-powered whiteboard, and live meeting intelligence.

## ✅ Features

### 🎥 Video Conferencing
- HD WebRTC video & audio (peer-to-peer via `simple-peer`)
- Google Meet-style dynamic grid layout
- Screen sharing with presenter layout (large screen + thumbnail strip)
- **Speaking indicator** — green animated border + pulsing dot when someone is talking (Web Audio API)
- Mic, camera, and screen share toggles with camera re-acquire fix

### 👥 Meeting Room UX
- Minimal control bar with pill-style buttons
- Participants panel (hidden by default, toggle from control bar)
- Username persistence via `localStorage`
- One-click meeting link copy
- Host badge detection (first joiner = host)

### 💻 Code Editor
- Monaco Editor with syntax highlighting
- 10+ languages (JS, TS, Python, Go, Rust, etc.)
- Host can set **View Only** or **Edit** mode for participants
- Real-time sync via WebSocket

### 🎨 Whiteboard
- Canvas-based drawing with pen, eraser, shapes
- Color picker, stroke width, clear, and download
- Host can set **View Only** or **Edit** mode for participants

### 🔐 Meeting Password System

| Feature | Description |
|---------|-------------|
| Optional password on create | Host can set a password when starting a meeting — leave blank for a public room |
| SHA-256 hashing | Passwords are never stored in plain text — hashed server-side before saving |
| Pre-join validation | Guests enter the Meeting ID + password on the home page; wrong password = blocked immediately |
| Public meetings | No password set → anyone with the link can join freely |
| Multiple isolated meetings | Every meeting has a unique UUID — multiple simultaneous meetings, fully separate |
| Instant error feedback | "Incorrect password" shown in-place without page reload |
| Secure join API | `POST /join/` validates password server-side and returns **403 Forbidden** if wrong |

---

- **Live transcription** — real-time captions using the browser Web Speech API (free, no API needed)
- **AI Summary** — powered by **Groq `llama-3.3-70b-versatile`**, generates:
  - Meeting summary paragraph
  - Key discussion points
  - Action items with assignees
  - Technical decisions with rationale
- Transcripts and summaries saved to the database
- **Post-meeting summary page** at `/meeting/<id>/summary`
- Heuristic fallback if AI service is unavailable

---

## 🛠 Tech Stack

### Frontend
- Next.js 14 (TypeScript, App Router)
- WebRTC — `simple-peer`
- WebSockets — Socket.IO client
- Monaco Editor
- Web Speech API (transcription)
- Web Audio API (speaking detection)
- Tailwind CSS + `lucide-react`

### Backend
- Django 5 + Django REST Framework
- Django Channels + Daphne (WebSockets)
- PostgreSQL
- Redis (channel layer)
- Groq AI (`llama-3.3-70b-versatile`)
- Celery (task queue, optional)

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.11+
- PostgreSQL 15+
- Redis 7+

### 1. Backend Setup

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
# .env is already configured — edit DB credentials if needed
python manage.py migrate
python manage.py runserver
```

Backend runs at `http://localhost:8000`

### 2. Frontend Setup

```bash
# from project root
npm install
npm run dev
```

Frontend runs at `http://localhost:3000`

### 3. Environment Variables

**`backend/.env`** (already created):
```env
SECRET_KEY=...
DEBUG=True
DB_NAME=devmeet
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=localhost
DB_PORT=5432
REDIS_URL=redis://localhost:6379/0
GROQ_API_KEY=<your-groq-api-key>
```

**`frontend/.env.local`** (create if missing):
```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=http://localhost:8000
```

### Docker (optional)

```bash
docker-compose up -d
```

---

## 📁 Project Structure

```
Meet/
├── backend/
│   ├── devmeet/            # Django project settings
│   ├── meetings/           # Main app
│   │   ├── models.py       # Meeting, Transcript, ActionItem, Summary, etc.
│   │   ├── views.py        # REST API endpoints
│   │   ├── consumers.py    # WebSocket consumer
│   │   ├── ai_service.py   # Groq AI summarization
│   │   └── serializers.py
│   ├── requirements.txt
│   └── .env
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Landing page
│   │   └── meeting/[id]/
│   │       ├── page.tsx                # Meeting room
│   │       └── summary/page.tsx        # Post-meeting AI summary
│   ├── components/
│   │   ├── VideoGrid.tsx               # Video grid + speaking indicators
│   │   ├── VideoControls.tsx           # Control bar
│   │   ├── ParticipantList.tsx
│   │   ├── CollaborativePanel.tsx      # Code/Whiteboard container + host permissions
│   │   ├── CodeEditor.tsx              # Monaco Editor
│   │   ├── Whiteboard.tsx              # Canvas whiteboard
│   │   └── TranscriptPanel.tsx         # Live captions + AI summary UI
│   └── hooks/
│       ├── useWebRTC.ts                # WebRTC peer connections
│       ├── useWebSocket.ts             # Socket.IO signaling
│       ├── useTranscription.ts         # Web Speech API + Groq integration
│       ├── useCodeEditor.ts
│       └── useWhiteboard.ts
├── docker-compose.yml
└── package.json
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/meetings/` | Create meeting |
| `GET` | `/api/meetings/` | List meetings |
| `GET` | `/api/meetings/{id}/` | Get meeting details |
| `POST` | `/api/meetings/{id}/join/` | Join meeting |
| `POST` | `/api/meetings/{id}/leave/` | Leave meeting |
| `GET/POST` | `/api/meetings/{id}/transcript/` | Get / save transcript entries |
| `POST` | `/api/meetings/{id}/generate-summary/` | Trigger AI summary generation |
| `GET` | `/api/meetings/{id}/summary/` | Get saved summary |
| `GET` | `/api/meetings/{id}/action-items/` | Get action items |
| `GET` | `/api/meetings/{id}/technical-decisions/` | Get technical decisions |
| `GET/PATCH` | `/api/meetings/{id}/code-session/` | Code editor state |
| `GET/PATCH` | `/api/meetings/{id}/whiteboard-session/` | Whiteboard state |

### WebSocket
```
ws://localhost:8000/ws/meeting/{meeting_id}/
```

---

## 🧠 How AI Transcription Works

1. Open the **Transcript** panel (📝 button in the control bar)
2. The browser's built-in **Web Speech API** starts listening — no external API needed
3. As you speak, captions appear in real-time, colour-coded by speaker
4. Completed utterances are saved to the backend database
5. Click **Generate AI Summary** → Groq `llama-3.3-70b-versatile` analyses the full transcript
6. The result (summary, key points, action items, technical decisions) is displayed instantly and saved
7. After the meeting, visit `/meeting/<id>/summary` to see the full report

---

## 🪪 License

MIT
