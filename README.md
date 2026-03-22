# 🌾 CropSense — AI Crop Recommendation System v2.0

## Features
- Real ML model (Random Forest, 98% accuracy)
- Multi-language: English / मराठी / हिंदी
- Login with Name, State, District, Email
- Auto GPS location + reverse geocoding
- Real-time market prices (Agmarknet API with fallback)
- Supabase database storage
- Explainable AI, Risk Analysis, Profit Estimation, Top 3 crops

## How to Run

### Backend (Terminal 1)
  cd backend
  npm install
  node server.js
Wait ~60-70 seconds for ML training. Then ready.

### Frontend (Terminal 2)
  cd frontend
  npm install
  npm run dev
Open: http://localhost:5173

## Supabase Setup (optional)
1. Copy: backend/.env.example → backend/.env
2. Add your SUPABASE_URL and SUPABASE_ANON_KEY
3. Run backend/schema.sql in Supabase SQL Editor

## API
  POST /api/recommend  — crop recommendation
  POST /api/user       — save user profile
  GET  /api/history    — past recommendations
  GET  /api/geocode    — reverse geocode GPS coords
  GET  /               — health check + model stats
