# Environment Setup Guide

## Backend Setup

1. **Create `.env` file in `/backend` directory:**
   ```bash
   cd backend
   cp .env.example .env
   ```

2. **Edit `/backend/.env` with your actual values:**
   ```env
   DATABASE_URL=postgresql://user:password@localhost:5432/hunter_db
   JWT_SECRET_KEY=your-secret-key-here-change-in-production
   JWT_ALGORITHM=HS256
   JWT_EXPIRATION_MINUTES=10080
   HOST=0.0.0.0
   PORT=8000
   CORS_ORIGINS=http://localhost:3000,http://localhost:8081
   ```

3. **The backend `.env` is already in `.gitignore` and won't be committed to git**

---

## Frontend Setup

1. **Create `.env` file in `/frontend` directory:**
   ```bash
   cd frontend
   cp .env.example .env
   ```

2. **Edit `/frontend/.env` based on your platform:**

   **For Android Emulator:**
   ```env
   API_BASE_URL=http://10.0.2.2:8000/api/v1
   ```

   **For iOS Simulator:**
   ```env
   API_BASE_URL=http://localhost:8000/api/v1
   ```

   **For Physical Device (replace with your computer's IP):**
   ```env
   API_BASE_URL=http://192.168.1.100:8000/api/v1
   ```

3. **After creating/editing `.env`, rebuild the app:**
   ```bash
   # For Android
   npm run android

   # For iOS (Mac only)
   cd ios && pod install && cd ..
   npm run ios
   ```

   **Note:** Changes to `.env` require a full rebuild, not just a reload!

---

## Verify Connection

1. **Start the backend server:**
   ```bash
   cd backend
   source venv/bin/activate
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

2. **Check backend is running:**
   - Open browser: http://localhost:8000
   - Should see: `{"message": "Hello World"}`

3. **Start the frontend:**
   ```bash
   cd frontend
   npm run android  # or npm run ios
   ```

4. **Test the connection:**
   - Try logging in or registering a new account
   - The app should successfully communicate with the backend

---

## Troubleshooting

### Frontend can't connect to backend:

1. **Check backend is running** on port 8000
2. **Verify `.env` file exists** in `/frontend` directory
3. **Rebuild the app** after changing `.env` (not just reload)
4. **For physical devices:** Use your computer's actual IP address, not localhost
5. **Check firewall:** Ensure port 8000 is not blocked

### Find your computer's IP:
- **Mac/Linux:** `ifconfig | grep inet`
- **Windows:** `ipconfig`

---

## Security Notes

- ✅ Both `.env` files are in `.gitignore` and won't be committed
- ✅ `.env.example` files are safe to commit (no sensitive data)
- ⚠️ Never commit actual `.env` files with real credentials
- ⚠️ Change `JWT_SECRET_KEY` in production to a strong random value
