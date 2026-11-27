# Health Pulse — Daily Wellness & AI Doctor

**Health Pulse** is a clean, user-friendly wellness web app featuring a safe bilingual AI Doctor chat (English & हिन्दी), Indian nutrition & seasonal care tips, habit streaks with achievement badges, daily challenges, a Sleep & Wellness Check-in, and a weekly summary report.

> **Important Wellness Notice:** Health Pulse provides general wellness guidance only. It never diagnoses illnesses or suggests medicines. Every AI reply clearly reminds users to talk to a parent or doctor for any real health concern.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend API:** Node.js + Express (`server.ts`) using `@google/genai` (keeps `GEMINI_API_KEY` safely on the server)
- **Authentication & Database:** Firebase Authentication (Email/Password & Google Sign-In) + Cloud Firestore

---

## Complete Firebase & Environment Setup Guide

### 1. Create a Firebase Project
1. Go to the [Firebase Console](https://console.firebase.google.com/) and sign in with your Google account.
2. Click **Add project** (or **Create a project**), name it `health-buddy` (or your preferred name), and follow the prompts to create it.
3. Inside your project dashboard, click the **Web (`</>`)** icon to register a web app.
4. Copy the generated `firebaseConfig` values (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).

### 2. Enable Authentication
1. In the Firebase Console left sidebar, open **Build > Authentication** and click **Get started**.
2. Go to the **Sign-in method** tab.
3. Click **Email/Password**, toggle **Enable** on, and click **Save**.
   *(Health Pulse sends an email verification link when a student registers with Email/Password so their data remains protected.)*
4. *(Optional)* Click **Google**, toggle **Enable** on, select a support email, and click **Save** so students can also sign in with Google.

### 3. Set Up Firestore Database & Collections
1. In the Firebase Console left sidebar, open **Build > Firestore Database** and click **Create database**.
2. Choose **Standard edition** (or your provisioned Enterprise database), pick a region close to your users (e.g., `asia-south1` for India), and start in **Production mode**.
3. Health Pulse automatically creates documents in the following structure once a verified user logs in (matching `firebase-blueprint.json`):
   - `users/{userId}` — Student profile (`ownerId`, `name`, `email`, `studentClass`, `favouriteFruit`, `favouriteSport`, `mode`, `language`, `totalPoints`, `currentStreak`, `bestStreak`, `badges`, `createdAt`, `updatedAt`)
   - `users/{userId}/chatMessages/{messageId}` — Persistent per-user AI chat history (`ownerId`, `role`, `text`, `mode`, `language`, `createdAt`, `updatedAt`)
   - `users/{userId}/habitLogs/{dateKey}` — Daily habit logs keyed by `YYYY-MM-DD` (`ownerId`, `date`, `waterGlasses`, `earlySleep`, `sleepHours`, `exerciseDone`, `stressFreeBreak`, `healthyTiffin`, `studyHours`, `breakMinutes`, `dailyChallengeDone`, `dailyChallengeId`, `pointsEarned`, `mood`, `createdAt`, `updatedAt`)
4. Apply the security rules from `firestore.rules` in **Firestore Database > Rules** (or deploy via Firebase CLI: `firebase deploy --only firestore:rules`). These rules restrict every read and write strictly to the signed-in, email-verified owner (`request.auth.uid == userId`).

### 4. Connect Firebase with the Frontend
1. Open `firebase-applet-config.json` in the project root.
2. Replace or verify the fields using your Firebase Web App config:
   ```json
   {
     "projectId": "your-firebase-project-id",
     "appId": "your-firebase-app-id",
     "apiKey": "your-firebase-web-api-key",
     "authDomain": "your-firebase-project-id.firebaseapp.com",
     "firestoreDatabaseId": "(default)",
     "storageBucket": "your-firebase-project-id.firebasestorage.app",
     "messagingSenderId": "your-messaging-sender-id"
   }
   ```
   *(If you created a named Firestore database instead of `(default)`, set `firestoreDatabaseId` to that database ID. `src/lib/firebase.ts` automatically reads this file.)*

### 5. Environment Variables Setup
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Set your server-side Gemini API key in `.env`:
   ```env
   GEMINI_API_KEY="your_actual_gemini_api_key"
   PORT=3000
   APP_URL="http://localhost:3000"
   ```
   Never prefix `GEMINI_API_KEY` with `VITE_`—it must remain strictly on the Express backend (`server.ts`).

---

## Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Start development server (Express + Vite on http://localhost:3000)
npm run dev

# 3. Type-check and build for production
npm run lint
npm run build
```
