# Gulsaga Hospitality v5 — source handoff
Latest version: 28 December 2026. The package includes the original website, redesigned hotel-first Home, existing comparison/results and membership features, all existing backend modules, role dashboards, new travel-agent approval/quotation workflow, and advanced rooms and guests selection with separate adults, children and ages per room.

## Quick private-style presentation on Windows
Extract the ZIP, open the project folder in terminal, then:
```bat
npm ci
npx vite build --config vite.presentation.config.ts
npx vite preview --config vite.presentation.config.ts --host 127.0.0.1
```
Open the localhost address printed by Vite. Presentation data is explicitly sample only. Real sign-in, bookings and payments are unavailable in the presentation. The five-role simulation is at /dashboard-preview/.

## Full source / development
Use Node.js 22 or later. From the project folder run npm ci, then install backend dependencies separately using cd backend and npm ci. Configure backend/.env from backend/.env.example with your own development credentials, then run npm run generate in the backend folder. Do not run migrations against an existing or production database without reviewing the schema first. See backend/docs/TRAVEL-BACKEND-HANDOVER.md for known legacy schema gaps and staging requirements. After your isolated development database is configured and schema verified, return to the project root and use npm run dev (or start the frontend and backend separately). Configure external mail, payments and WhatsApp only in a secure staging setup.

## Verification
Frontend: 36 passing tests; normal and private preview builds passed. Rooms & guests tested in browser with three rooms, six adults, two children aged under one and nine; allocation preserved in hotel results. Backend: 40 passing tests, one real MySQL integration skipped; isolated travel quote workflow passed previously. No real MySQL migrations, provider calls or real payments performed. The package is not a production-ready deployment.
Node modules, generated Prisma clients, machine-specific builds, actual .env files and live secrets are excluded. Reinstall using the lockfiles.
