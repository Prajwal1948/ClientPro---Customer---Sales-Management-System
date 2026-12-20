# ClientPro — Customer & Sales Management System

ClientPro is a full-stack CRM (Customer Relationship Management) application built with **React.js**, **Tailwind CSS**, **Redux Toolkit**, **Axios**, **Node.js**, **Express.js**, and **MongoDB**.

It provides complete end-to-end customer lifecycle management, interactive drag-and-drop sales pipeline tracking, role-based access control (RBAC), follow-up reminders, interaction timelines, team performance tracking, analytics charts, and CSV reporting.

---

## Project Structure

```text
clientpro/
├── API_DOCUMENTATION.md
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/          # Environment & MongoDB connection
│   │   ├── controllers/     # Express request/response handlers (MVC)
│   │   ├── middleware/      # JWT auth, RBAC, validation, error handler
│   │   ├── models/          # Mongoose schemas: User, Customer, Lead, Employee, Activity, Reminder
│   │   ├── routes/          # Modular REST API routers
│   │   ├── seed/            # Database seed script
│   │   ├── services/        # Business logic & MongoDB aggregations
│   │   ├── utils/           # AppError, asyncHandler, JWT, CSV exporter, query helpers
│   │   └── validators/      # express-validator request validation chains
│   └── tests/               # Unit/route contract tests & MongoDB integration tests
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── api/             # Axios client with JWT interceptors & CSV downloader
        ├── components/      # Reusable UI, layout shell, modals, activity composer
        ├── pages/           # Dashboard, Customers, Leads, Pipeline, Reminders, Employees, Analytics, Auth
        ├── store/           # Redux Toolkit store & domain slices
        └── utils/           # Currency, date, stage metadata formatters
```

---

## Key Features

### Frontend
- **Authentication**: Login & registration with JWT persistence and quick-fill demo credentials.
- **Executive Dashboard**: Live KPI cards, 6-month revenue & pipeline trend chart, stage distribution chart, upcoming follow-ups, recent activities, and top sales reps.
- **Customer Management**: Full CRUD, search, status & industry filters, column sorting, pagination, CSV export, and dedicated customer detail pages.
- **Lead Management & Sales Pipeline**: Table view + 7-stage interactive **Drag-and-Drop Kanban Pipeline** (`New` -> `Contacted` -> `Qualified` -> `Proposal` -> `Negotiation` -> `Closed Won` / `Closed Lost`). Moving a deal to `Closed Won` automatically converts/links a Customer record.
- **Lead Assignment & RBAC**: Admins and Managers can assign leads to sales executives and manage employee records.
- **Notes & Interaction History**: Log calls, emails, meetings, and internal notes on both customers and leads with type filtering.
- **Follow-up Reminders**: Schedule, filter (`All`, `Upcoming`, `Overdue`, `Completed`), and mark reminders complete from detail pages, dashboard, or the reminders hub.
- **Employee Management**: Track sales executives, territories, monthly targets, and target attainment progress bars.
- **Analytics & CSV Export**: Interactive Recharts dashboards and one-click CSV exports for Customers, Leads, and Sales Performance reports.

### Backend
- Strict **MVC architecture** separating `routes`, `controllers`, `services`, `models`, `validators`, and `middleware`.
- **JWT authentication** & **Role-Based Authorization** (`admin`, `manager`, `sales_executive`).
- **express-validator** request validation and centralized Express error handling.
- **MongoDB / Mongoose** models: `User`, `Customer`, `Lead`, `Employee`, `Activity`, `Reminder`.

---

## Getting Started

### Prerequisites
- **Node.js** v18+ (tested on v22)
- **npm** v9+
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas connection string)

### 1. Backend Setup

```bash
cd clientpro/backend
cp .env.example .env
npm install
```

Update `clientpro/backend/.env` with your MongoDB connection string (`MONGO_URI`) and a secure `JWT_SECRET`.

> **Zero-Config Local Development**: If MongoDB is not running locally on `127.0.0.1:27017` in `development` mode, the backend automatically starts a persistent embedded MongoDB instance (stored in `clientpro/backend/.local-db`) and auto-seeds demo data on first boot.

Seed the database manually (when using an external MongoDB instance):

```bash
npm run seed
```

Start the backend API server:

```bash
npm run dev
```

The API runs on `http://localhost:5000/api`.

### 2. Frontend Setup

```bash
cd clientpro/frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Seeded Demo Credentials

After running `npm run seed`, you can sign in using any of the following roles:

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@clientpro.io` | `Password123!` |
| **Manager** | `manager@clientpro.io` | `Password123!` |
| **Sales Executive** | `liam@clientpro.io` | `Password123!` |
| **Sales Executive** | `sofia@clientpro.io` | `Password123!` |
| **Sales Executive** | `noah@clientpro.io` | `Password123!` |

---

## Running Tests & Production Build

### Backend Unit & Route Contract Tests
```bash
cd clientpro/backend
npm test
```

### Backend Full MongoDB Integration Tests
Set `TEST_MONGO_URI` (or ensure `mongodb-memory-server` can download MongoDB binaries):
```bash
cd clientpro/backend
npm run test:integration
```

### Frontend Production Build
```bash
cd clientpro/frontend
npm run build
```

---

## API Reference
See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for full endpoint specifications, query parameters, and payload examples.
