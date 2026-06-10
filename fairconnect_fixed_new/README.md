# FairConnect – Job Fair Management System

> **MERN Stack Semester Project**  
> Amna Malik (22i-2715) · Aymen Akhtar (22i-2476)  
> Department of Software Engineering, FAST NUCES

---

## 🗂 Project Structure

```
fairconnect/
├── backend/          ← Node.js + Express.js REST API
│   ├── config/       ← DB connection, Passport OAuth, seed data
│   ├── middleware/   ← JWT auth, role guards, file upload, error handler
│   ├── models/       ← Mongoose schemas (User, Student, Company, Fair, Job, Application, Review)
│   └── routes/       ← All API endpoints
│
└── frontend/         ← React + Vite + Redux Toolkit
    └── src/
        ├── api/      ← Axios instance with JWT interceptors
        ├── components/ ← Layout (Sidebar + Topbar)
        ├── pages/    ← Admin, Student, Company page components
        └── store/    ← Redux slices (auth, fairs, jobs, applications, companies)
```

---

## ⚙️ Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Frontend    | React 18, Vite, Redux Toolkit, Recharts |
| Backend     | Node.js, Express.js                 |
| Database    | MongoDB + Mongoose                  |
| Auth        | JWT (jsonwebtoken) + Google OAuth 2.0 (Passport.js) |
| File Upload | Multer                              |
| Analytics   | PostHog                             |
| Validation  | express-validator                   |

---

## 🚀 Setup Instructions

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- npm

---

### 1. Clone / Extract the project

```bash
cd fairconnect
```

---

### 2. Backend Setup

```bash
cd backend
npm install
```

Edit `.env` and fill in your values:

```env
MONGO_URI=mongodb://localhost:27017/fairconnect
JWT_SECRET=your_secret_here
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
POSTHOG_API_KEY=your_posthog_key
CLIENT_URL=http://localhost:5173
```

**Seed demo data (optional but recommended):**

```bash
node config/seed.js
```

**Start the backend:**

```bash
npm run dev     # with nodemon (hot-reload)
# OR
npm start       # production
```

Backend runs at: `http://localhost:5000`

---

### 3. Frontend Setup

```bash
cd ../frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## 🔑 Demo Login Credentials (after seeding)

| Role         | Email                      | Password    |
|--------------|----------------------------|-------------|
| Admin (TPO)  | admin@fast.edu.pk          | admin123    |
| Student      | i222715@nu.edu.pk          | student123  |
| Student      | i222476@nu.edu.pk          | student123  |
| Company      | careers@arbisoft.com       | company123  |

---

## 🌐 API Endpoints

### Auth
| Method | Endpoint                    | Description              |
|--------|-----------------------------|--------------------------|
| POST   | /api/auth/register          | Register student/company |
| POST   | /api/auth/login             | Login → JWT token        |
| GET    | /api/auth/google            | Google OAuth login       |
| GET    | /api/auth/me                | Get current user         |
| PUT    | /api/auth/password          | Change password          |

### Job Fairs
| Method | Endpoint         | Access |
|--------|-----------------|--------|
| GET    | /api/fairs       | Public |
| POST   | /api/fairs       | Admin  |
| PUT    | /api/fairs/:id   | Admin  |
| DELETE | /api/fairs/:id   | Admin  |

### Companies
| Method | Endpoint                    | Access  |
|--------|-----------------------------|---------|
| GET    | /api/companies              | Public  |
| GET    | /api/companies/pending      | Admin   |
| POST   | /api/companies/approve/:id  | Admin   |
| POST   | /api/companies/reject/:id   | Admin   |
| PUT    | /api/companies/:id          | Company |

### Jobs
| Method | Endpoint              | Access  |
|--------|-----------------------|---------|
| GET    | /api/jobs             | Public  |
| GET    | /api/jobs/company/mine| Company |
| POST   | /api/jobs             | Company |
| PUT    | /api/jobs/:id         | Company |
| DELETE | /api/jobs/:id         | Company/Admin |

### Applications
| Method | Endpoint                     | Access  |
|--------|------------------------------|---------|
| POST   | /api/applications            | Student |
| GET    | /api/applications/me         | Student |
| GET    | /api/applications/company    | Company |
| GET    | /api/applications/all        | Admin   |
| PUT    | /api/applications/:id/status | Company/Admin |

### Reviews
| Method | Endpoint                   | Access  |
|--------|----------------------------|---------|
| POST   | /api/reviews               | Student |
| GET    | /api/reviews/company/:id   | Public  |
| GET    | /api/reviews/me            | Student |

### Analytics
| Method | Endpoint                   | Access |
|--------|----------------------------|--------|
| GET    | /api/analytics/dashboard   | Admin  |
| GET    | /api/analytics/placement   | Admin  |

---

## 👥 Role-Based Access

| Feature                       | Admin | Student | Company |
|-------------------------------|-------|---------|---------|
| Dashboard & Analytics         | ✅    | —       | —       |
| Manage Job Fairs (CRUD)       | ✅    | —       | —       |
| Approve/Reject Companies      | ✅    | —       | —       |
| View All Students             | ✅    | —       | —       |
| Browse Job Fairs              | —     | ✅      | —       |
| Browse & Apply to Jobs        | —     | ✅      | —       |
| Track Applications            | —     | ✅      | —       |
| View Interview Schedule       | —     | ✅      | —       |
| Write Reviews                 | —     | ✅      | —       |
| Post & Manage Jobs            | —     | —       | ✅      |
| View & Update Applicants      | —     | —       | ✅      |
| Manage Interview Slots        | —     | —       | ✅      |
| Company Profile Setup         | —     | —       | ✅      |

---

## 🔗 External APIs

- **Google OAuth 2.0** — Social login via Passport.js
- **PostHog** — User analytics and booth traffic tracking

---

## 📁 File Uploads

Uploaded files are stored in:
- `backend/uploads/resumes/` — Student CVs (.pdf, .doc, .docx)
- `backend/uploads/logos/`   — Company logos (.jpg, .png)

Served at: `http://localhost:5000/uploads/...`

---

## 👩‍💻 Contribution

| Member        | Responsibilities |
|---------------|-----------------|
| Amna Malik    | User Panel (Profile, Browse Fairs, Browse Jobs, Applications, Reviews) · Backend: Job routes, Application routes, Review routes, External API integration |
| Aymen Akhtar  | Admin Panel (Dashboard, Fair Management, Company Approval, Student Management, Reports) · Backend: Auth routes, Fair routes, Company routes, Admin middleware |
