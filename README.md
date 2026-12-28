# 🎓 CodeSchool — Enterprise Monorepo Course Platform

![CodeSchool Banner](https://img.shields.io/badge/CodeSchool-E--Learning%20Platform-00FF88?style=for-the-badge&logo=codeforces&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-v20-green?style=for-the-badge&logo=nodedotjs)
![Express](https://img.shields.io/badge/Express-v5.2-black?style=for-the-badge&logo=express)
![React](https://img.shields.io/badge/React-v18.2-blue?style=for-the-badge&logo=react)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb)
![Vercel](https://img.shields.io/badge/Vercel-Frontend-black?style=for-the-badge&logo=vercel)
![Render](https://img.shields.io/badge/Render-Backend-46E3B7?style=for-the-badge&logo=render)

> **CodeSchool** is an e-learning & cohort platform built with a decoupled React SPA + Node.js Express architecture. Designed for ultra-fast response times, high concurrent traffic, strict financial tracking, and robust admin security controls.

---

## 📑 Table of Contents
1. [Architecture Overview](#-architecture-overview)
2. [Key Features](#-key-features)
3. [System Scalability & Performance Engineering](#-system-scalability--performance-engineering)
4. [Security & Authentication Hardening](#-security--authentication-hardening)
5. [Database Schemas & Data Modeling](#-database-schemas--data-modeling)
6. [API Reference](#-api-reference)
7. [System Workflows & Sequence Diagrams](#-system-workflows--sequence-diagrams)
8. [Deployment Architecture](#-deployment-architecture)
9. [Local Development Setup](#-local-development-setup)

---

## 🏗️ Architecture Overview

The system uses a **decoupled monorepo design**:
* **Frontend**: React 18 SPA powered by Vite, Tailwind CSS, and Framer Motion, hosted on Vercel's Edge CDN.
* **Backend**: Express 5 REST API running on an always-on Node.js runtime (Render), connected to MongoDB Atlas.
* **API Proxy Layer**: Vercel Reverse Proxy (`vercel.json`) proxies `/api/*` requests directly to Render, eliminating browser CORS preflight overhead and securing origin topology.

```
       ┌────────────────────────┐
       │   Client Browser SPA   │
       └───────────┬────────────┘
                   │
                   ▼ (Vercel Edge Proxy)
    ┌───────────────────────────────────────┐
    │  https://code-school-delta.vercel.app │
    └──────┬─────────────────────────┬──────┘
           │                         │
           ▼ (Static Assets)         ▼ (/api/* Rewrites)
     [Vercel CDN]          [Render Node.js Backend]
                                     │
                                     ▼
                             [MongoDB Atlas DB]
```

---

## ✨ Key Features

* 🔐 **Multi-Factor Admin Authentication**: Mandatory 2FA OTP sent via SMTP for high-privilege operations.
* 🛡️ **Shared Admin Session Revocation**: Admin sessions are persisted in MongoDB and checked on every protected admin request, so revocation works across multiple Render instances.
* 🛒 **Pre-flight Duplicate Purchase Prevention**: Automated cart filtering preventing users from re-purchasing already-owned courses across outside-login and logged-in states.
* 📊 **Lesson-Level Progress Engine**: Students mark enrolled-course lessons complete; the API calculates progress from unique completed lesson IDs and unlocks certificates at 100%.
* 🔗 **Immutable Slug Routing**: Decoupled SEO-friendly URL slugs (`/courses/agentic-ai-2026`) from immutable internal database BSON ObjectIds.
* 💰 **Financial Ledger Tracking**: Separate immutable `Order` logs tracking exact monetary transaction histories.

---

## ⚡ System Scalability & Performance Engineering

To ensure **CodeSchool** can withstand sudden viral traffic spikes (e.g., product launches, social media traffic) and process millions of database records without crashing, three core optimizations were implemented:

### 1. 🚀 In-Memory Storefront Caching (5-Minute TTL)
* **Problem**: The public storefront (`GET /api/courses`) receives 95%+ of total site traffic. Executing database reads on every request under heavy load leads to database throttling.
* **Solution**: Implemented an in-memory application cache with a 5-minute TTL. Storefront requests hit RAM instantly (< 2ms response time), reducing MongoDB read IOPs by 99%.
* **Cache Eviction Strategy**: Any mutation operation by an Admin (`POST`, `PUT`, or `DELETE` on courses) instantly invalidates the cache (`Cache.courses = null`), ensuring zero stale data presentation to buyers.

### 2. ⚡ Database B-Tree Indexing ($O(\log N)$ Queries)
* **Problem**: Unindexed queries on large collections perform costly full-collection table scans.
* **Solution**: Applied targeted single-field and compound indexes across Mongoose schemas:
  * `courseSchema.index({ isHidden: 1, createdAt: -1 })`: Speeds up public catalog queries.
  * `userSchema.index({ email: 1 })`: Guarantees $O(1)$ / $O(\log N)$ auth lookup times.
  * `orderSchema.index({ userId: 1, createdAt: -1 })`: Accelerates user purchase history rendering.

### 3. 📉 $O(1)$ Memory API Pagination
* **Problem**: Executing `User.find({})` on large databases (e.g., 1,000,000 users) pulls gigabytes of raw JSON into server RAM, triggering Node.js Out-Of-Memory (OOM) process crashes.
* **Solution**: Implemented offset-based pagination (`skip` and `limit`) on `/api/admin/users`. Server RAM consumption remains constant $O(1)$ regardless of user base size.

---

## 🔒 Security & Authentication Hardening

1. **SHA-256 Password Hashing**: Passwords are standardly hashed using SHA-256 via native `crypto` with legacy plain-text fallback support.
2. **Brute-Force OTP Destruction**: Wrong OTP attempts immediately nullify the stored `signupOtp` and `resetOtp` in the database, preventing dictionary attacks.
3. **SMTP Cooldown Cooldowns**: Rate-limited email OTP triggers to prevent SMTP quota exhaustion and spam attacks.
4. **Database-Backed Admin Sessions**: Each admin login creates a MongoDB `AdminSession` record keyed by a signed JWT `jti`. Every admin API request checks that the record is active and unexpired. Revocation updates the shared database, so other application instances reject the session on the next request. Expired records are removed by a MongoDB TTL index.

---

## 🗄️ Database Schemas & Data Modeling

### 1. `Course` Schema
```javascript
{
  slug:        { type: String, required: true, unique: true, index: true },
  title:       { type: String, required: true },
  price:       { type: String, required: true },
  badge:       { type: String },
  schedule:    { type: String },
  certificate: { type: String, default: 'Yes' },
  language:    { type: String, default: 'English' },
  classType:   { type: String, default: 'Live Classes' },
  image:       { type: String, required: true },
  features:    [{ type: String }],
  isHidden:    { type: Boolean, default: false },
  modules: [{
    title: String,
    lessons: [{ _id: ObjectId, title: String, videoUrl: String, durationMinutes: Number }]
  }]
}
```

### 2. `User` Schema
```javascript
{
  name:               { type: String, required: true },
  email:              { type: String, required: true, unique: true, lowercase: true, index: true },
  password:           { type: String, required: true },
  isAdmin:            { type: Boolean, default: false },
  adminInvitePending: { type: Boolean, default: false },
  adminInvitedBy:     { type: String, default: null },
  signupOtp:          { type: String, default: null },
  signupOtpExpiry:    { type: Date, default: null },
  purchasedCourses: [{
    courseId:   { type: Schema.Types.ObjectId, ref: 'Course', required: true },
    progress:            { type: Number, default: 0, min: 0, max: 100 },
    completedLessonIds:  [{ type: Schema.Types.ObjectId }],
    completed:           { type: Boolean, default: false },
    completedAt:         { type: Date, default: null },
    enrolledAt:          { type: Date, default: Date.now }
  }]
}
```

### 3. `AdminSession` Schema (Shared Session Store)
```javascript
{
  jti:       { type: String, required: true, unique: true },
  userId:    { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  expiresAt: { type: Date, required: true, expires: 0 },
  revokedAt: { type: Date, default: null }
}
```

### 4. `Order` Schema (Financial Ledger)
```javascript
{
  userId:        { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  courseIds:     [{ type: Schema.Types.ObjectId, ref: 'Course' }],
  totalAmount:   { type: Number, required: true },
  currency:      { type: String, default: 'INR' },
  status:        { type: String, enum: ['success', 'failed', 'pending'], default: 'success' }
}
```

---

## 📡 API Reference

### Public APIs
| Method | Endpoint | Description | Cache Status |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/courses` | Fetch all active public courses | **Cached (5m TTL)** |
| `GET` | `/api/courses/:slug` | Fetch single course by slug | Uncached |
| `POST` | `/api/auth/login` | User/Admin authentication | — |
| `POST` | `/api/auth/verify-2fa` | Verify Admin 2FA OTP | — |
| `POST` | `/api/auth/send-otp` | Request Signup/Password Reset OTP | Rate limited |
| `POST` | `/api/checkout` | Purchase courses & write Order ledger | Invalidate Cache |

### Authenticated Student APIs
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/courses/me/enrolled` | Fetch the signed-in student's course enrollments and lesson progress |
| `POST` | `/api/progress/:courseId/lessons/:lessonId/complete` | Mark an enrolled student's lesson complete and recalculate progress |
| `GET` | `/api/courses/me/certificate/:courseId` | Return certificate data for a completed course |

### Admin APIs (`x-admin-token` Required)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/admin/users` | Fetch paginated user list (`?page=1&limit=50`) |
| `POST` | `/api/admin/users/:userId/revoke-sessions` | Revoke all active sessions for another administrator in MongoDB |
| `POST` | `/api/admin/courses` | Create new course (evicts storefront cache) |
| `PUT` | `/api/admin/courses/:id` | Update existing course (evicts storefront cache) |
| `DELETE` | `/api/admin/courses/:id` | Delete course & pull references from users |

---

## 🔄 System Workflows

### Checkout & Order Creation Sequence
```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Frontend as React SPA (Vercel)
    participant Backend as Express API (Render)
    participant DB as MongoDB Atlas

    User->>Frontend: Click Checkout
    Frontend->>Backend: POST /api/checkout { email, courseIds }
    Backend->>DB: Query User & validate course ObjectIds
    Backend->>DB: Create Order document (Ledger)
    Backend->>DB: $push to User.purchasedCourses
    Backend->>DB: Populate course details
    DB-->>Backend: Updated User Document
    Backend-->>Frontend: Return HTTP 200 + Updated User State
    Frontend->>User: Clear Cart & Show Success Modal
```

---

## 🚀 Deployment Architecture

| Tier | Provider | Configuration |
| :--- | :--- | :--- |
| **Frontend** | Vercel | Single-Page Application (Vite Build) with `vercel.json` API Rewrites |
| **Backend** | Render | Node.js Environment (`npm start`), persistent RAM state |
| **Database** | MongoDB Atlas | Cloud Mongoose Cluster |

---

## 💻 Local Development Setup

### 1. Clone & Install
```bash
git clone https://github.com/negi30/CodeSchool.git
cd CodeSchool

# Install Backend
cd backend && npm install

# Install Frontend
cd ../frontend && npm install
```

### 2. Configure Environment Variables
Create `backend/.env`:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
EMAIL_USER=your_gmail_address
EMAIL_PASS=your_gmail_app_password
ADMIN_PASSWORD=your_secure_admin_password
```

### 3. Run Locally
```bash
# Terminal 1: Start Backend
cd backend && npm run dev

# Terminal 2: Start Frontend
cd frontend && npm run dev
```

Visit `http://localhost:5173` in your browser.


---

## Implementation and deployment notes

The implementation includes lesson-level completion tracking, calculated course progress, printable completion certificates, MongoDB-backed administrator sessions, cross-instance session revocation, a guest-persistent cart that filters already-owned courses after login, and administrator invitation acceptance.

### Password hashing compatibility

Passwords are hashed with SHA-256 using Node.js native `crypto`, as specified in this README. Existing legacy plain-text passwords are accepted for one successful login and upgraded to SHA-256. SHA-256 is not a password-specific key derivation function; for a new public production system, Argon2id or bcrypt is generally safer. It is retained here to match the requested project specification.

### Lesson progress and admin-session behavior

- Lesson completion is idempotent: completing the same lesson more than once does not increase the percentage twice. The server verifies that the lesson belongs to the course and that the current user is enrolled.
- Progress is calculated as `round(unique completed lessons / total course lessons * 100)`. A course with no lessons remains at 0% and cannot generate a completion certificate.
- Admin JWTs include a unique `jti`. The corresponding `AdminSession` record is created only after successful email OTP verification. `x-admin-token` must match the bearer token, and the database session must be active and unexpired.
- Revoking an administrator marks all of their active session records as revoked. Other Render instances see the change because MongoDB is the shared source of truth.

### Automated tests

Run `npm test --prefix backend` to execute backend unit tests. These cover progress calculation, duplicate lesson completion counting, empty courses, and existing utility behavior. A live MongoDB Atlas integration test is still required to verify multi-instance revocation and the complete HTTP workflow in a deployed environment.

### Local configuration

Copy `backend/.env.example` to `backend/.env`. Set `MONGO_URI`, `JWT_SECRET` (at least 32 characters), `CLIENT_URL`, `EMAIL_USER`, `EMAIL_PASS`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Never commit `.env` files. If SMTP is not configured during local development, the OTP is printed in the backend terminal.

Install and run:

```bash
npm install --prefix backend
npm install --prefix frontend
npm run seed --prefix backend
npm run dev --prefix backend
npm run dev --prefix frontend
```

The frontend runs at `http://localhost:5173`; the API runs at `http://localhost:5000`.

### Deployment configuration

- Render uses `render.yaml` with `backend` as the service root. Configure the environment variables shown in `backend/.env.example` in the Render dashboard.
- Vercel uses `frontend` as the project root and `dist` as the output directory. Update the Render service URL in `frontend/vercel.json` (and the root `vercel.json` if deploying from the repository root).
- Set Render `CLIENT_URL` to the exact Vercel origin.
- MongoDB transaction support requires a replica set; MongoDB Atlas provides this.
- Admin sessions are stored in MongoDB. Each protected admin request validates its session record, and revocation is shared across instances. Expired records are TTL-cleaned by MongoDB; TTL cleanup is asynchronous, while authorization checks expiry immediately.
- The checkout endpoint records an internal successful order and enrollment. It does not charge a card or integrate an external payment provider because no payment gateway is specified in the supplied project README.

### Additional API routes

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/accept-admin-invite` | Accept an administrator invitation and set a password |
| POST | `/api/admin/invitations` | Invite an administrator by email |
| POST | `/api/admin/users/:userId/revoke-sessions` | Revoke another administrator's database-backed sessions |
| POST | `/api/progress/:courseId/lessons/:lessonId/complete` | Record lesson completion and recalculate enrollment progress |
| GET | `/api/courses/me/certificate/:courseId` | Return certificate data for a completed course |

