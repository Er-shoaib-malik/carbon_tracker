# 🌿 EcoTrack — Carbon Footprint Tracker

A full-stack MERN application to track, analyze, and reduce your carbon footprint — with an AI-powered sustainability coach using Google Gemini.

---

## ✨ Features

- **📊 Dashboard** — Real-time emission overview, trend charts, insights
- **🗂️ Activity Logging** — Track transport, energy, food, shopping, waste & more
- **📈 Analytics** — Monthly trends, category breakdowns, global comparisons, radar charts
- **🎯 Goals** — Set CO₂ reduction goals with milestones and progress tracking
- **🤖 EcoMind AI Chatbot** — Gemini-powered sustainability coach with personalized advice
- **🏅 Badges & Streaks** — Gamification to keep you motivated
- **👤 Profile** — Manage targets, preferences, and track achievements

---

## 🛠️ Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | React 18, React Router v6, Recharts |
| Backend   | Node.js, Express.js                 |
| Database  | MongoDB + Mongoose                  |
| Auth      | JWT + bcrypt                        |
| AI        | Google Gemini 1.5 Flash API         |
| Styling   | Custom CSS (Dark Luxury Theme)      |
| Fonts     | Playfair Display + DM Sans          |

---

## 🚀 Quick Setup

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Google Gemini API key ([get one free](https://aistudio.google.com/))

---

### 1. Clone & Install

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

---

### 2. Configure Backend

```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/carbon-tracker
JWT_SECRET=your_super_secret_key_here_change_this
GEMINI_API_KEY=your_gemini_api_key_here
NODE_ENV=development
```

> **Get a FREE Gemini API key:** https://aistudio.google.com/app/apikey

---

### 3. Start the Application

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# Runs on http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm start
# Runs on http://localhost:3000
```

---

### 4. Open the App

Navigate to **http://localhost:3000**, create an account, and start tracking! 🌱

---

## 📁 Project Structure

```
carbon-tracker/
├── backend/
│   ├── server.js              # Express app entry point
│   ├── .env.example           # Environment variables template
│   ├── models/
│   │   ├── User.js            # User schema with badges & streaks
│   │   ├── Activity.js        # Activity schema with emission factors
│   │   └── Goal.js            # Goal schema with progress tracking
│   ├── routes/
│   │   ├── auth.js            # Register, login, profile
│   │   ├── activities.js      # CRUD + emission calculation
│   │   ├── dashboard.js       # Overview, trends, insights
│   │   ├── goals.js           # Goal management
│   │   └── chatbot.js         # Gemini AI integration
│   └── middleware/
│       └── auth.js            # JWT authentication
│
└── frontend/
    └── src/
        ├── App.js             # Routes and layout
        ├── index.css          # Premium dark theme CSS
        ├── context/
        │   └── AuthContext.jsx
        ├── utils/
        │   └── api.js         # Axios API client
        ├── components/
        │   ├── Sidebar.jsx    # Navigation sidebar
        │   └── ChatBot.jsx    # Floating AI chatbot
        └── pages/
            ├── Login.jsx      # Auth pages
            ├── Register.jsx
            ├── Dashboard.jsx  # Main overview
            ├── Activities.jsx # Activity management
            ├── Analytics.jsx  # Charts & analytics
            ├── Goals.jsx      # Goal tracking
            └── Profile.jsx    # User profile
```

---

## 🌍 Carbon Emission Factors

The app uses evidence-based emission factors from various environmental studies:

| Category   | Examples                                      |
|------------|-----------------------------------------------|
| Transport  | Car: 0.17–0.21 kg/km, Flight: 0.195–0.255 kg/km |
| Energy     | Electricity: 0.233 kg/kWh, Natural Gas: 2.04 kg/m³ |
| Food       | Beef: 27 kg/kg, Vegetables: 2.0 kg/kg         |
| Shopping   | Electronics: 70 kg/item, Clothing: 20 kg/item |

---

## 🔑 API Endpoints

### Auth
| Method | Endpoint              | Description       |
|--------|-----------------------|-------------------|
| POST   | /api/auth/register    | Create account    |
| POST   | /api/auth/login       | Login             |
| GET    | /api/auth/me          | Get profile       |
| PUT    | /api/auth/profile     | Update profile    |

### Activities
| Method | Endpoint                    | Description             |
|--------|-----------------------------|-------------------------|
| GET    | /api/activities             | Get all (with filters)  |
| POST   | /api/activities             | Log new activity        |
| PUT    | /api/activities/:id         | Update activity         |
| DELETE | /api/activities/:id         | Delete activity         |
| GET    | /api/activities/summary     | Quick stats             |

### Dashboard
| Method | Endpoint                   | Description          |
|--------|----------------------------|----------------------|
| GET    | /api/dashboard/overview    | Full dashboard data  |
| GET    | /api/dashboard/trends      | Chart data           |
| GET    | /api/dashboard/insights    | AI-generated insights|

### Goals
| Method | Endpoint         | Description    |
|--------|------------------|----------------|
| GET    | /api/goals       | Get all goals  |
| POST   | /api/goals       | Create goal    |
| PUT    | /api/goals/:id   | Update goal    |
| DELETE | /api/goals/:id   | Delete goal    |

### Chatbot
| Method | Endpoint                    | Description         |
|--------|-----------------------------|---------------------|
| POST   | /api/chatbot/message        | Send message to AI  |
| GET    | /api/chatbot/suggestions    | Get starter prompts |

---

## 💡 Tips

- The app works without a Gemini API key (with fallback responses), but configuring one unlocks the full AI experience
- Start by registering an account, then log a few activities in different categories
- Set a goal to see your progress tracked automatically
- Ask EcoMind for personalized tips based on your actual data

---

## 📄 License

MIT — Free to use and modify.

---

Made with 💚 for the planet 🌍
