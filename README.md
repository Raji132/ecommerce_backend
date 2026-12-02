# E-Commerce Backend

A modular Node.js backend for E-Commerce, built using an NPM workspaces monorepo structure matching the architectural pattern of `company_management_backend`.

---

## Architecture Overview

```text
ecommerce_backend/
├── package.json              # Monorepo root configuration & scripts
├── .env                      # Root environment variables
├── .env.example              # Environment variables template
├── .gitignore
├── README.md
├── packages/
│   └── database/             # Shared Prisma ORM package (@ecommerce/database)
│       ├── package.json
│       ├── index.js
│       └── prisma/
│           ├── index.js      # PrismaClient & PostgreSQL adapter initialization
│           └── schema.prisma # E-Commerce schema (Users, Addresses, Products, Orders, Cart)
└── apps/
    └── main-backend/         # Main Express API service (@ecommerce/main-backend)
        ├── package.json
        ├── index.js          # App bootstrap & database connection
        ├── app.js            # Express app setup, CORS, Helmet, Logger, Error handler
        └── src/
            ├── controller/   # Request/response handlers (Auth, User)
            ├── middleware/   # JWT authentication & role-based access
            ├── routes/       # Express route definitions
            ├── service/      # Business logic & Prisma database interactions
            ├── utils/        # AppError, catchAsync, catchAsyncPrismaError, logger, hocError
            └── validation/   # Joi schemas & validation middleware
```

---

## Getting Started

### 1. Prerequisites
- **Node.js**: v18+ (tested with v24)
- **NPM**: v9+ (or `npm.cmd` on Windows)
- **PostgreSQL**: Running instance (local or hosted like Supabase, Neon, AWS RDS)

### 2. Install Dependencies
Run from the root directory (`ecommerce_backend/`):
```bash
npm install
```

### 3. Setup Environment Variables
Copy `.env.example` to `.env` (already done for initial setup):
```bash
cp .env.example .env
```
Ensure your `DATABASE_URL` in `.env` is updated with your PostgreSQL credentials:
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/ecommerce_db?schema=public"
JWT_SECRET="super_secret_jwt_key_ecommerce_2026"
JWT_EXPIRE_TIME="7d"
PORT=5000
```

### 4. Database Setup (Prisma)
Generate Prisma Client:
```bash
npm run db:generate
```
Push the schema to your database (for development):
```bash
npm run db:push
```
Or create and run migrations:
```bash
npm run db:migrate
```

### 5. Start Development Server
```bash
npm run dev:backend
```
The server will start at: `http://localhost:5000`

---

## Available API Endpoints

### Health Check
- **GET** `/api/health` - Check server status

### Authentication (`/api/auth`)
- **POST** `/api/auth/register` - Register a new customer / vendor / admin
  ```json
  {
    "name": "John Doe",
    "email": "john@example.com",
    "password": "secretpassword",
    "phoneNumber": "9876543210",
    "role": "CUSTOMER"
  }
  ```
- **POST** `/api/auth/login` - Login with email and password
  ```json
  {
    "email": "john@example.com",
    "password": "secretpassword"
  }
  ```
- **GET** `/api/auth/me` - Get logged-in user profile (Requires `Authorization: Bearer <token>` header)

### User Profile (`/api/user`)
- **GET** `/api/user/profile` - Get full user profile with addresses (Requires Bearer token)
- **PUT** `/api/user/profile` - Update profile name, phone, or avatar (Requires Bearer token)

---

## Monorepo Commands

| Command | Description |
| :--- | :--- |
| `npm run dev:backend` | Start main-backend with nodemon hot reload |
| `npm run start:backend` | Start main-backend in production mode |
| `npm run db:generate` | Generate Prisma client from schema |
| `npm run db:push` | Push schema changes directly to PostgreSQL |
| `npm run db:migrate` | Create and apply migration |
| `npm run db:studio` | Launch Prisma Studio GUI |
| `npm run db:format` | Format `schema.prisma` file |
