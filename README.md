# Premium Scrum Poker 🎲

A premium, Dungeons & Dragons themed Scrum Poker application for agile teams. 
Features real-time estimation with XP and leveling system, multi-team support, and a sleek dark mode.

## Tech Stack
-   **Frontend**: Angular (Standalone Components, SCSS, Bootstrap 5)
-   **Backend**: Firebase Cloud Functions (Node.js)
-   **Persistence**: Firebase Firestore
-   **Hosting**: Firebase Hosting

## Setup & Local Development

### 1. Prerequisites
-   Node.js 18+
-   Firebase CLI (`npm install -g firebase-tools`)

### 2. Configuration
Create `scrumpoker-frontend/src/environments/environment.ts` (and `.development.ts`) with your Firebase configuration. 
Check `scrumpoker-frontend/src/environments/environment.example.ts` for the format.

### 3. Local Start (Emulator)
Run the following script to start Firestore, Cloud Functions, and the Angular server locally:
```bash
./start-local.sh
```

### 4. Deployment
Run the deployment script to build the frontend and push to Firebase Hosting and Functions:
```bash
./deploy.sh
```

## Features
-   Real-time estimation without SSE (Direct Firestore Listeners)
-   PO Role with Admin Password management
-   Multiple Teams per Room (e.g. Frontend, Backend, Design)
-   Leaderboards & Scoring
-   Premium D&D Card Design & Dark Mode
-   Backlog persistence in Firestore

## License
MIT (or your preferred license)
