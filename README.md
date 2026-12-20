# SnipLink — URL Shortener & Analytics

A full-stack URL Shortener built with Node.js, Express, MongoDB (Mongoose), JWT authentication, and React (Vite).

> **Features:** User registration & login (JWT), per-user URL ownership, random CSPRNG short codes, optional custom aliases, public `302` redirection with minimal privacy-preserving click tracking, URL listing & deletion, and a daily click-trend Analytics Dashboard.

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher; tested with v26.13.0)
- npm
- [MongoDB](https://www.mongodb.com/) running locally (default: `mongodb://127.0.0.1:27017`) or a MongoDB connection URI

## Project Structure

```text
SnipLink/
├── client/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AnalyticsDashboard.jsx
│   │   │   ├── AuthForm.jsx
│   │   │   ├── Icons.jsx
│   │   │   ├── ShortUrlResult.jsx
│   │   │   ├── UrlForm.jsx
│   │   │   └── UrlList.jsx
│   │   ├── services/
│   │   │   └── urlApi.js
│   │   ├── App.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── controllers/
│   │   │   ├── analyticsController.js
│   │   │   ├── authController.js
│   │   │   ├── healthController.js
│   │   │   ├── redirectController.js
│   │   │   └── urlController.js
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   └── errorHandler.js
│   │   ├── models/
│   │   │   ├── Click.js
│   │   │   ├── Url.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── analyticsRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   ├── healthRoutes.js
│   │   │   ├── redirectRoutes.js
│   │   │   └── urlRoutes.js
│   │   ├── utils/
│   │   │   ├── generateShortCode.js
│   │   │   ├── token.js
│   │   │   └── validateUrl.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── SnipLink_Project_Documentation.pdf
├── .gitignore
└── README.md
```

## Setup & Environment Configuration

Never commit `.env` files or real credentials.

### 1. Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env
```

Environment variables (`server/.env`):

| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Port the Express server listens on | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/url_shortener` |
| `BASE_URL` | Base URL used when building short links | `http://localhost:5000` |
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS | `http://localhost:5173` |
| `JWT_SECRET` | Secret used to sign and verify JWTs | *(long random string)* |
| `JWT_EXPIRES_IN` | Token lifetime (optional, default `7d`) | `7d` |

### 2. Frontend (`client/`)

```bash
cd client
npm install
cp .env.example .env
```

Environment variables (`client/.env`):

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Backend API origin used by the frontend | `http://localhost:5000` |

## Running the Application

Start MongoDB, then open **two terminals**:

**Terminal 1 — Backend (http://localhost:5000):**

```bash
cd server
npm run dev
```

*(Or `npm start` for a normal run without auto-reload.)*

**Terminal 2 — Frontend (http://localhost:5173):**

```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

### Production Build Check (Frontend)

```bash
cd client
npm run build
```

## REST API Endpoints

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Check server health and MongoDB connection status |
| `POST` | `/api/auth/register` | Public | Create a user account and return a JWT |
| `POST` | `/api/auth/login` | Public | Authenticate an existing user and return a JWT |
| `GET` | `/api/auth/me` | `Bearer` JWT | Return the authenticated user profile |
| `POST` | `/api/urls` | `Bearer` JWT | Validate URL, accept optional `customAlias`, and save for the signed-in user |
| `GET` | `/api/urls` | `Bearer` JWT | List URLs owned by the signed-in user (newest first) |
| `GET` | `/api/urls/:id` | `Bearer` JWT | Get details for one URL owned by the signed-in user |
| `DELETE` | `/api/urls/:id` | `Bearer` JWT | Delete a URL owned by the signed-in user and its click records |
| `GET` | `/api/analytics?days=7` | `Bearer` JWT | Get summary KPIs, zero-filled daily click trends (`1..90` days), and top links |
| `GET` | `/:shortCode` | Public | Record a click, increment `clickCount`, and redirect (`302`) to the original URL |

### Create URL Request (`POST /api/urls`)

```json
{
  "originalUrl": "https://www.example.com/some/long/path",
  "customAlias": "my-link"
}
```

### Success Response (`201 Created`)

```json
{
  "success": true,
  "data": {
    "id": "676524...",
    "originalUrl": "https://www.example.com/some/long/path",
    "shortCode": "my-link",
    "shortUrl": "http://localhost:5000/my-link",
    "clickCount": 0,
    "isActive": true,
    "expiresAt": null,
    "createdAt": "2026-12-20T07:12:00.000Z"
  }
}
```

## Security & Privacy Decisions

- Only `http:` and `https:` URLs are accepted; the backend never fetches user-submitted URLs.
- Short codes are generated with `crypto.randomInt` (7-character base62) and protected by a unique MongoDB index with retry handling (`409` on exhaustion or taken custom alias).
- Passwords are hashed with `bcryptjs` and hidden from queries via `select: false`.
- Private URL management endpoints enforce `ownerId` isolation (returning `404` on unowned/missing IDs).
- Redirects use `302 Found` so browsers do not permanently cache redirects and skip click tracking.
- Click tracking stores only `{ urlId, clickedAt }` — no raw IP addresses, location, or visitor fingerprints.
- Errors return consistent `{ success: false, message }` JSON without exposing stack traces or internal details.

## Documentation

A complete 12-page technical guide (architecture diagrams, ER diagram, API reference, request flows, security decisions, setup, testing summary, and interview Q&A) is included in [`SnipLink_Project_Documentation.pdf`](./SnipLink_Project_Documentation.pdf).
