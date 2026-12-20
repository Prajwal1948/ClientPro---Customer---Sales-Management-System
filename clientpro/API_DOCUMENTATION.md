# ClientPro API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require an `Authorization` header:

```http
Authorization: Bearer <jwt_token>
```

---

## Response Format

### Success Response
```json
{
  "success": true,
  "message": "Optional human-readable message",
  "data": { ... }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    { "field": "email", "message": "Valid email is required" }
  ]
}
```

---

## 1. Health Check
- **GET** `/health` *(Public)*
  - Returns API uptime health check.

---

## 2. Authentication (`/auth`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register a new user & create/link Employee profile |
| POST | `/auth/login` | Public | Authenticate user and receive JWT token |
| GET | `/auth/me` | Protected | Fetch logged-in user & linked employee profile |
| PUT | `/auth/profile` | Protected | Update `name`, `phone`, `department`, `avatar` |
| PUT | `/auth/password` | Protected | Change password (`currentPassword`, `newPassword`) |

### `POST /auth/login` Request Body
```json
{
  "email": "admin@clientpro.io",
  "password": "Password123!"
}
```

---

## 3. Customers (`/customers`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/customers` | Protected | Paginated list with `search`, `status`, `industry`, `source`, `assignedTo`, `sortBy`, `sortOrder`, `page`, `limit` |
| GET | `/customers/export` | Protected | Download filtered customer records as CSV (`text/csv`) |
| GET | `/customers/:id` | Protected | Customer profile + associated leads, activities, and reminders |
| POST | `/customers` | Protected | Create a new customer |
| PUT | `/customers/:id` | Protected | Update customer fields (logs status change activity automatically) |
| DELETE | `/customers/:id` | Admin, Manager | Delete customer and clean up associated activities/reminders |

---

## 4. Leads & Sales Pipeline (`/leads`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/leads` | Protected | Paginated leads with `search`, `stage`, `status`, `priority`, `source`, `assignedTo`, `sortBy`, `sortOrder`, `page`, `limit` |
| GET | `/leads/pipeline` | Protected | Pipeline stages (`new`, `contacted`, `qualified`, `proposal`, `negotiation`, `won`, `lost`) with deal lists, counts, and total values |
| GET | `/leads/export` | Protected | Download filtered leads as CSV |
| GET | `/leads/:id` | Protected | Lead details + activity history + reminders |
| POST | `/leads` | Protected | Create a new lead |
| PUT | `/leads/:id` | Protected | Full update of lead |
| PATCH | `/leads/:id/stage` | Protected | Drag-and-drop pipeline stage transition (`stage`, `position`, `lostReason`). Auto-converts/links a Customer when moved to `won`. |
| PATCH | `/leads/:id/status` | Protected | Update lead status (`open`, `in_progress`, `won`, `lost`) |
| PATCH | `/leads/:id/assign` | Admin, Manager | Assign or unassign lead to a sales executive (`assignedTo` employee ID) |
| DELETE | `/leads/:id` | Admin, Manager | Delete lead and its activities/reminders |

---

## 5. Employees (`/employees`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/employees` | Protected | Paginated team directory enriched with deal stats (`totalLeads`, `wonLeads`, `wonRevenue`, `activePipeline`) |
| GET | `/employees/sales-executives` | Protected | Active sales executives/managers list for assignment dropdowns |
| GET | `/employees/:id` | Protected | Employee profile with assigned leads and customers |
| POST | `/employees` | Admin, Manager | Create employee (optionally create linked User login with `createUserAccount: true` + `password`) |
| PUT | `/employees/:id` | Admin, Manager | Update employee profile, target, or status |
| DELETE | `/employees/:id` | Admin | Delete employee and unassign their leads/customers |

---

## 6. Activities, Notes & Interaction History (`/activities`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/activities` | Protected | Filter by `customerId`, `leadId`, `type`, `page`, `limit` |
| POST | `/activities` | Protected | Record a `note`, `call`, `email`, `meeting`, or `follow_up` |
| PUT | `/activities/:id` | Creator, Admin, Manager | Update an activity entry |
| DELETE | `/activities/:id` | Creator, Admin, Manager | Delete an activity entry |

---

## 7. Follow-up Reminders (`/reminders`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/reminders` | Protected | Filter by `scope` (`all`, `upcoming`, `overdue`, `completed`), `priority`, `type`, `search`, `customerId`, `leadId`, `assignedTo` |
| POST | `/reminders` | Protected | Schedule a follow-up reminder |
| PUT | `/reminders/:id` | Protected | Update reminder details |
| PATCH | `/reminders/:id/complete` | Protected | Toggle completion status (`pending` <-> `completed`) |
| DELETE | `/reminders/:id` | Protected | Delete a reminder |

---

## 8. Analytics & Reporting (`/analytics`)

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/analytics/overview` | Protected | Returns KPIs, `pipelineByStage`, `leadsBySource`, `monthlyRevenue` (6-month trend), `topExecutives`, `recentActivities`, and `upcomingReminders` |
| GET | `/analytics/export` | Protected | Export CSV report (`?type=sales_performance`, `leads`, or `customers`) |
