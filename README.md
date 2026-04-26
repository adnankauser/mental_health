# 🧠 MindCare AI — Digital Mental Health Support System for Students

A full-stack, startup-ready mental health platform built with React.js, Node.js + Express, and MongoDB. Designed to help students manage stress, anxiety, depression, and academic pressure through AI-based support, self-assessment tools, and professional resources.

---

## 🌟 Features

| Feature | Description |
|---|---|
| 🔐 Authentication | JWT login/signup, bcrypt password hashing, role-based access (Admin/Student) |
| 🧪 Self-Assessment | PHQ-9, GAD-7, Stress & Burnout tests with risk scoring and history |
| 🤖 AI Chat Support | 24×7 AI companion (ChatGPT + smart fallback), crisis detection |
| 📊 Mood Tracker | Daily check-ins (mood, stress, sleep, workload) with charts |
| 🔮 AI Stress Prediction | ML-style prediction based on 14-day mood history |
| 👤 Counseling | Book anonymous sessions with counselors, cancel appointments |
| 👥 Peer Community | Anonymous posts, likes, comments, content moderation |
| 🚨 Emergency Help | Helplines, breathing exercise, 5-4-3-2-1 grounding, crisis chat |
| 📚 Resource Library | Articles, videos, meditation guides — filterable by category |
| ⏱️ Study Planner | Pomodoro timer with progress ring, habits checklist, breathing guide |
| 🛠️ Admin Dashboard | User management, counselor CRUD, high-risk monitoring, stats charts |
| 🔑 Password Reset | OTP-based full password reset flow |

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (or local MongoDB)

### 1. Clone & Install

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Configure Environment

Edit `backend/.env`:

```env
MONGODB_URI=your_mongodb_atlas_connection_string
PORT=4000
JWT_SECRET=your_secure_secret_key

# Optional: Enable real AI responses
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4o-mini
```

Edit `frontend/.env` (create if not exists):

```env
VITE_API_URL=http://localhost:4000
```

### 3. Run

```bash
# Terminal 1 — Backend
cd backend
npm run dev

# Terminal 2 — Frontend
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

### Default Admin Account
- Email: `admin@campusmind.com`
- Password: `admin123`

> ⚠️ Change the admin password after first login in production.

---

## 🏗️ Project Structure

```
mindcare-ai/
├── backend/
│   ├── server.js        # Express app, all API routes
│   ├── models.js        # Mongoose schemas
│   ├── db.js            # MongoDB connection
│   └── .env             # Environment variables
└── frontend/
    └── src/
        ├── pages/       # All page components
        ├── components/  # Layout, ProtectedRoute
        └── context/     # AuthContext (JWT state)
```

---

## 🔒 Security

- Passwords hashed with bcrypt (10 rounds)
- JWT authentication on all protected routes
- Rate limiting on auth (20 req/15min) and AI (60 req/min) endpoints
- Crisis keyword detection with automatic helpline display
- Input validation on all API endpoints

---

## 🌐 Deployment

### Frontend (Vercel)
```bash
cd frontend
npm run build
# Deploy dist/ folder to Vercel
```

Set environment variable: `VITE_API_URL=https://your-backend.onrender.com`

### Backend (Render / Railway)
- Set all `.env` variables in the platform dashboard
- Start command: `node server.js`
- MongoDB Atlas: Allow `0.0.0.0/0` in Network Access for cloud deployment

---

## 🤖 AI Chat Setup

Without an OpenAI key, the app uses smart fallback responses. To enable real AI:

1. Get an API key from [platform.openai.com](https://platform.openai.com)
2. Add to `backend/.env`: `OPENAI_API_KEY=sk-...`
3. Restart the backend

---

## 📋 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/forgot-password` | Send OTP |
| POST | `/api/auth/verify-otp` | Verify OTP |
| POST | `/api/auth/reset-password` | Reset password |
| POST | `/api/mood` | Log mood entry |
| GET | `/api/mood` | Get mood history |
| GET | `/api/mood/prediction` | AI stress prediction |
| POST | `/api/assessment` | Submit assessment |
| GET | `/api/assessment/history` | Assessment history |
| GET | `/api/counselors` | List counselors |
| POST | `/api/appointments` | Book appointment |
| PATCH | `/api/appointments/:id/cancel` | Cancel appointment |
| GET/POST | `/api/community` | Community posts |
| GET | `/api/resources` | Resource library |
| GET | `/api/helplines` | Crisis helplines |
| POST | `/api/ai/chat` | AI chat |
| GET | `/api/admin/stats` | Platform statistics |

---

## 🛡️ Crisis Safety

The platform includes multiple layers of crisis support:
- Keyword detection in chat and community posts
- Automatic helpline display when crisis keywords detected
- Emergency page with breathing exercises and grounding techniques
- Trusted contact alert system
- Location sharing for emergency services

**This platform is not a substitute for professional mental health care. If you're in crisis, please call a helpline immediately.**

---

## 📄 License

MIT — Free to use and modify for educational and non-commercial purposes.
