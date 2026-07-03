# Healthcare Appointment & Follow-up Manager

> A production-inspired full-stack healthcare appointment management platform built with the **MERN Stack**, featuring secure authentication, AI-powered patient assistance, Google Calendar integration, automated background jobs, and robust appointment scheduling.

![MERN](https://img.shields.io/badge/Stack-MERN-green)
![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue)
![JWT](https://img.shields.io/badge/Auth-JWT-orange)
![MongoDB](https://img.shields.io/badge/Database-MongoDB-success)
![License](https://img.shields.io/badge/License-MIT-blue)

---

# Overview

This project is a modern healthcare appointment platform that enables patients, doctors, and administrators to efficiently manage appointments while ensuring data consistency and preventing scheduling conflicts.

The application incorporates AI to assist patients before appointments and generate post-visit summaries, while background job processing automates notifications, slot expiration, and leave management.

---

# Features

## Authentication & Authorization

* JWT Authentication
* Secure HTTP-only Cookies
* Role-Based Access Control (Patient / Doctor / Admin)
* Protected Routes

## Appointment Management

* Book Appointments
* Hold Appointment Slots
* Cancel Appointments
* Prevent Double Booking
* Automatic Slot Release
* Doctor Leave Management

## AI Integration

Powered by **Google Gemini**

* Pre-visit symptom analysis
* Patient-friendly visit summaries
* Medication schedule generation
* Follow-up recommendations

## Notifications

* Email confirmations
* Appointment reminders
* Cancellation notifications
* Retry mechanism for failed deliveries

## Google Calendar Integration

Doctors can connect their Google Calendar to automatically create calendar events for confirmed appointments.

## Background Processing

Implemented using **Agenda.js**

Automated jobs include:

* Slot hold expiration
* Leave cancellation processing
* Notification queue processing
* Retry handling

---

# Tech Stack

## Frontend

* React 18
* TypeScript
* Vite
* React Router
* Tailwind CSS

## Backend

* Node.js
* Express.js
* TypeScript

## Database

* MongoDB
* Mongoose

## Authentication

* JWT
* HTTP-only Cookies

## AI

* Google Gemini API

## Background Jobs

* Agenda.js

## Email

* Nodemailer

## Validation

* Zod

## Calendar

* Google Calendar API

---

# Project Structure

```text
healthcare-mern/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── jobs/
│   │   ├── utils/
│   │   └── server.ts
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── api/
│   │   └── App.tsx
│
└── README.md
```

---

# Getting Started

## Prerequisites

* Node.js 18+
* MongoDB Atlas
* Google Gemini API Key
* Google OAuth Credentials
* SMTP Email Credentials

## Installation

### Clone Repository

```bash
git clone <repository-url>
cd healthcare-mern
```

### Backend

```bash
cd backend

npm install

cp .env.example .env

npm run seed

npm run dev
```

Backend runs on:

```text
http://localhost:5000
```

### Frontend

```bash
cd frontend

npm install

npm run dev
```

Frontend runs on:

```text
http://localhost:5173
```

---

# Environment Variables

```env
MONGO_URI=
JWT_SECRET=

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

GEMINI_API_KEY=

SMTP_HOST=
SMTP_USER=
SMTP_PASS=

CLIENT_URL=
```

---

# API Highlights

| Method | Endpoint                        | Description         |
| ------ | ------------------------------- | ------------------- |
| POST   | `/api/auth/register`            | Register User       |
| POST   | `/api/auth/login`               | Login               |
| GET    | `/api/auth/me`                  | Current User        |
| GET    | `/api/doctors`                  | List Doctors        |
| POST   | `/api/slots/hold`               | Hold Slot           |
| POST   | `/api/appointments`             | Book Appointment    |
| GET    | `/api/appointments`             | View Appointments   |
| POST   | `/api/appointments/:id/cancel`  | Cancel Appointment  |
| POST   | `/api/appointments/:id/summary` | Generate AI Summary |

---

# Architecture

```text
React
   │
   ▼
Express API
   │
   ├── JWT Authentication
   ├── Appointment Service
   ├── AI Service
   ├── Notification Queue
   └── Google Calendar
           │
           ▼
       MongoDB
```

---

# Key Engineering Highlights

* Atomic slot booking to prevent race conditions
* MongoDB transactions for booking consistency
* Retry-based notification system
* AI service fallback handling
* Secure cookie-based authentication
* Background job scheduling
* Modular service architecture
* Production-ready API organization

---

# Future Enhancements

* SMS Notifications
* Video Consultation
* Payment Gateway Integration
* Electronic Health Records
* Multi-language Support
* Docker & Kubernetes Deployment
* CI/CD Pipeline
* Analytics Dashboard

---

# Screenshots

Add application screenshots here.

```text
Home Page

Doctor Dashboard

Patient Dashboard

Appointment Booking

AI Summary

Admin Panel
```

---

# Author

**Shubham Srivastava**

MERN Stack Developer | AI Enthusiast

**Skills**

* React
* TypeScript
* Node.js
* Express.js
* MongoDB
* Python
* AI Integration
