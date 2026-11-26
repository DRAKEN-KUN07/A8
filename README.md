# TaskFlow — Full-Stack To-Do List Application

A full-stack To-Do List application built with **Node.js**, **Express.js**, **MongoDB (Mongoose)** on the backend using a clean **Controller–Service–Routes** architecture, integrated with a responsive **React + Vite + Axios** frontend.

---

## Table of Contents

1. [Project Structure](#project-structure)
2. [Tech Stack](#tech-stack)
3. [Backend API Reference](#backend-api-reference)
4. [Environment Variables](#environment-variables)
5. [Local Setup & Running](#local-setup--running)
6. [Testing (Automated & Postman)](#testing-automated--postman)
7. [Deployment Guide (Render & Netlify)](#deployment-guide-render--netlify)
8. [Design Decisions & Enhancements](#design-decisions--enhancements)
9. [Challenges Faced & Solutions](#challenges-faced--solutions)

---

## Project Structure

```text
A8/
├── backend/
│   ├── postman/
│   │   └── ToDo_List_API.postman_collection.json
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js                  # MongoDB connection & graceful shutdown
│   │   ├── controllers/
│   │   │   └── task.controller.js     # HTTP request/response handlers
│   │   ├── middlewares/
│   │   │   ├── error.middleware.js    # Centralized 404 and error handler
│   │   │   └── validate.middleware.js # Request body, query, and ObjectId validation
│   │   ├── models/
│   │   │   └── Task.js                # Mongoose Task schema, indexes, and sync hooks
│   │   ├── routes/
│   │   │   ├── index.js               # /api/health & route mounting
│   │   │   └── task.routes.js         # /api/tasks REST routes
│   │   ├── services/
│   │   │   └── task.service.js        # Business logic, search, filtering, sorting, stats
│   │   ├── utils/
│   │   │   ├── AppError.js            # Operational error class
│   │   │   └── asyncHandler.js        # Async Express error forwarding wrapper
│   │   ├── app.js                     # Express app configuration (CORS, Helmet, JSON)
│   │   └── server.js                  # Entry point & signal handling
│   ├── tests/
│   │   └── task.api.test.js           # End-to-end API integration tests
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── axiosClient.js         # Axios instance & error normalization interceptor
│   │   ├── components/
│   │   │   ├── FilterBar.jsx          # Search, status tabs, priority & sort controls
│   │   │   ├── HeaderStats.jsx        # Summary metrics, progress bar, API health badge
│   │   │   ├── TaskForm.jsx           # Create & edit task modal with validation
│   │   │   ├── TaskItem.jsx           # Task card with status toggle, edit, delete confirm
│   │   │   ├── TaskList.jsx           # Dynamic list, loading & empty states
│   │   │   └── ToastBanner.jsx        # Error alert banner & status toast notifications
│   │   ├── hooks/
│   │   │   └── useTasks.js            # Task state, debounced search, request cancellation
│   │   ├── services/
│   │   │   └── taskApi.js             # Task HTTP functions using Axios
│   │   ├── test/
│   │   │   ├── App.test.jsx           # Frontend integration tests (Vitest + RTL)
│   │   │   └── setup.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── netlify.toml                       # Netlify frontend build & SPA redirect config
├── render.yaml                        # Render backend Blueprint config
└── README.md
```

---

## Tech Stack

- **Backend**: Node.js (ES Modules), Express.js, Mongoose, MongoDB, Helmet, CORS, Morgan, dotenv
- **Frontend**: React 18, Vite, Axios, Lucide Icons, custom responsive CSS
- **Testing**: Node built-in test runner (`node --test`), Supertest, `mongodb-memory-server`, Vitest, React Testing Library

---

## Backend API Reference

Base URL (local): `http://localhost:5000/api`

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Returns API & MongoDB connection health status |
| `GET` | `/tasks` | Lists tasks with `search`, `status`, `priority`, `category`, `sortBy`, `order`, `page`, `limit`, plus aggregate `meta.stats` |
| `GET` | `/tasks/:id` | Retrieves a single task by MongoDB ObjectId |
| `POST` | `/tasks` | Creates a new task (`title` required; optional `description`, `priority`, `status`, `category`, `dueDate`) |
| `PUT` / `PATCH` | `/tasks/:id` | Updates task details |
| `PATCH` | `/tasks/:id/status` | Dedicated endpoint to update `status` (`pending`, `in-progress`, `completed`) or `completed` (`boolean`) |
| `DELETE` | `/tasks/completed` | Bulk-deletes all completed tasks |
| `DELETE` | `/tasks/:id` | Deletes a single task by ID |

### Sample Request (`POST /api/tasks`)

```json
{
  "title": "Finish Assignment 8",
  "description": "Connect React frontend to Express and MongoDB backend",
  "priority": "high",
  "status": "pending",
  "category": "Study",
  "dueDate": "2026-12-01"
}
```

---

## Environment Variables

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env`:

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | HTTP port for Express server | `5000` |
| `NODE_ENV` | Runtime environment (`development` / `production`) | `development` |
| `MONGODB_URI` | MongoDB local or MongoDB Atlas connection string | `mongodb://127.0.0.1:27017/todo_list_db` |
| `USE_IN_MEMORY_DB` | Set `true` to run locally with an ephemeral in-memory MongoDB server when no local `mongod` is installed | `false` |
| `CORS_ORIGIN` | Comma-separated allowed frontend origins | `http://localhost:5173` |

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL of the Express API (including `/api`) | `http://localhost:5000/api` |

---

## Local Setup & Running

### Prerequisites
- Node.js `>= 20` and npm
- MongoDB running locally **or** a MongoDB Atlas URI (or use `npm run dev:memory` in `backend` for an instant ephemeral MongoDB instance)

### 1. Start the Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI (or run dev:memory without a local MongoDB server)
npm run dev
```

To run locally without installing MongoDB locally:

```bash
npm run dev:memory
```

The API will listen on `http://localhost:5000`.

### 2. Start the Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api` to `http://localhost:5000` automatically in development when `VITE_API_BASE_URL=/api`, or connects directly to `http://localhost:5000/api`.

---

## Testing (Automated & Postman)

### Automated Backend Integration Tests
Runs real HTTP requests via Supertest against an isolated `mongodb-memory-server` database:

```bash
cd backend
npm test
```

### Automated Frontend Tests & Production Build

```bash
cd frontend
npm test
npm run build
```

### Postman Testing
1. Start the backend server (`npm run dev` or `npm run dev:memory`).
2. Import [`backend/postman/ToDo_List_API.postman_collection.json`](backend/postman/ToDo_List_API.postman_collection.json) into Postman.
3. Verify the `baseUrl` collection variable is set to `http://localhost:5000/api`.
4. Run **Health Check** → **Create Task** (automatically saves `taskId`) → **Get All Tasks** → **Update Task Details** → **Update Task Status** → **Validation Error Test** → **Delete Task**.

---

## Deployment Guide (Render & Netlify)

### 1. Backend on Render (with MongoDB Atlas)
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas), add a database user, allow network access (`0.0.0.0/0` for Render), and copy the `mongodb+srv://...` connection string.
2. Push this repository to GitHub.
3. On [Render](https://render.com), create a **New Web Service** (or use the root `render.yaml` Blueprint):
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Environment Variables**:
     - `NODE_ENV=production`
     - `MONGODB_URI=<your-atlas-connection-string>`
     - `CORS_ORIGIN=https://<your-netlify-site>.netlify.app`
4. Verify deployment at `https://<your-render-service>.onrender.com/api/health`.

### 2. Frontend on Netlify
1. On [Netlify](https://www.netlify.com), import the GitHub repository (`netlify.toml` preconfigures `base = "frontend"`, `command = "npm run build"`, `publish = "dist"`, and SPA redirects).
2. Add the environment variable in Netlify Site Settings:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`
3. Deploy and update `CORS_ORIGIN` on Render with your live Netlify URL if needed.

---

## Design Decisions & Enhancements

- **Layered Backend Architecture (Controller → Service → Model/Routes)**: Keeping business logic, MongoDB aggregation queries, and status synchronization in `task.service.js` keeps controllers concise and makes the API straightforward to test and extend.
- **Unified `status` & `completed` Synchronization**: The Mongoose `Task` schema supports three workflow states (`pending`, `in-progress`, `completed`) alongside a boolean `completed` flag, kept synchronized in `pre('validate')` and service normalization so both status dropdowns and quick-complete checkboxes stay consistent.
- **Semantic Sorting via MongoDB Aggregation**: Sorting by `priority` maps `high > medium > low` numerically instead of alphabetically, and sorting by `dueDate` places tasks without a due date after tasks with explicit due dates.
- **Global Stats Returned in List Metadata**: Returning global task counts (`total`, `pending`, `inProgress`, `completed`) inside `meta.stats` keeps dashboard counters accurate even while filtering or searching the task list.
- **Responsive Frontend UX & State Management**: Extracted API integration into `axiosClient.js` + `taskApi.js` and stateful synchronization into `useTasks.js`, adding per-task loading states, inline delete confirmation, overdue due-date indicators, and toast feedback.

---

## Challenges Faced & Solutions

1. **Synchronizing `status` and `completed` Across Multiple Endpoints**
   - *Challenge*: Users can toggle a task via a checkbox (`completed: true/false`) or select a specific workflow state (`pending`, `in-progress`, `completed`). Updating only one field causes data drift.
   - *Solution*: Added validation to reject contradictory payloads (`status: 'completed'` with `completed: false`) and centralized synchronization inside `TaskSchema.pre('validate')` and `task.service.js` using document `.save()` rather than bypassing hooks.
2. **Stale Search Responses During Rapid Typing**
   - *Challenge*: Issuing an Axios `GET /tasks` call on every keystroke can cause slower earlier responses to overwrite newer filtered results.
   - *Solution*: Combined a `280ms` debounce on the search input with `AbortController` request cancellation inside `useTasks.js` so stale in-flight requests are aborted cleanly.
3. **Regex Injection / Special Characters in Search Queries**
   - *Challenge*: Typing characters like `(v2)` or `C++` into the search input directly inside MongoDB `$regex` throws regex syntax errors.
   - *Solution*: Escaped all RegExp metacharacters in `escapeRegExp()` before constructing case-insensitive MongoDB `$regex` filters.
4. **Friendly Error Normalization Between Express and React**
   - *Challenge*: Different failures (Express validation arrays, 404s, malformed JSON, network timeouts on cold-started hosting) produce different shapes of errors in Axios.
   - *Solution*: Standardized backend errors via `AppError` + `error.middleware.js` (`{ success: false, message, code, errors }`) and added an Axios response interceptor (`extractErrorMessage`) that extracts readable user messages and surfaces a retry action in `ErrorBanner`.
