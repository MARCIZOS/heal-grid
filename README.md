# Heal Grid (MedSewa)

A telemedicine web app for rural healthcare, built around the Nabha region of Punjab. Patients, doctors and pharmacies each get their own dashboard, and consultations happen over peer-to-peer video in the browser.

**Live app:** https://heal-grid.web.app

## Features

- **Role-based access**: separate registration, login and dashboards for patients, doctors and pharmacies, with protected routes.
- **Video consultations**: peer-to-peer WebRTC calls (simple-peer), with a Socket.IO server handling the signalling (join room, send/return signal).
- **Consultations API**: create a consultation, list consultations by patient or by doctor, and update a consultation's status.
- **Doctor tools**: appointments view, availability management, patient records and report generation.
- **Patient tools**: health records, a symptom checker and a medicines page.
- **Pharmacy dashboard**: add and manage medicines.
- **Three languages**: English, Hindi and Punjabi via i18next, switchable from the navbar.

## Tech stack

| Layer | Tools |
|---|---|
| Front end | React 18, TypeScript, Vite, Tailwind CSS, React Router, Zustand, i18next, Headless UI, lucide-react |
| Backend services | Firebase Authentication, Cloud Firestore, Cloud Storage, Firebase Hosting |
| API & signalling | Node.js, Express, Socket.IO, firebase-admin, Cloudinary (deployed on Render) |
| Video | WebRTC via simple-peer |

## Project structure

```
health-main/          React + TypeScript front end (Firebase Hosting)
  src/pages/          Landing, login/registration, patient, doctor and pharmacy pages
  src/components/     Video consultation, modals, layout, language toggle
  src/i18n/           English, Hindi and Punjabi translations
  firestore.rules     Firestore security rules
  storage.rules       Storage security rules
server/               Express + Socket.IO API (Render)
  src/routes/         Consultation endpoints
  render.yaml         Render deployment config
```

## Run locally

**Front end**

```bash
cd health-main
npm install
npm run dev
```

Set `VITE_API_URL` and `VITE_SOCKET_URL` to point at the API server.

**API server**

```bash
cd server
npm install
cp .env.example .env   # add your Firebase Admin and Cloudinary settings
npm run build && npm start
```

## Deployment

- Front end: Firebase Hosting (`firebase deploy` from `health-main/`).
- API: Render web service, configured in `server/render.yaml`.
