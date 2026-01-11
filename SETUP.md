# Quick Setup Guide

## Prerequisites

- Node.js 18+ installed
- PostgreSQL 14+ installed and running
- npm or yarn

## Step-by-Step Setup

### 1. Install Dependencies

```bash
# Install root dependencies (for concurrently)
npm install

# Install server dependencies
cd server
npm install

# Install client dependencies  
cd ../client
npm install
```

### 2. Database Setup

1. Create a PostgreSQL database:
```bash
# Using psql
createdb notion_clone

# Or using SQL
psql -U postgres
CREATE DATABASE notion_clone;
```

2. Create `server/.env` file:
```env
PORT=3001
NODE_ENV=development
DATABASE_URL="postgresql://username:password@localhost:5432/notion_clone?schema=public"
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**Important:** Replace `username` and `password` with your PostgreSQL credentials, and change `JWT_SECRET` to a secure random string.

### 3. Initialize Database

```bash
cd server

# Generate Prisma client
npm run prisma:generate

# Run migrations to create tables
npm run prisma:migrate
```

When prompted for a migration name, enter something like `init` or `initial_schema`.

### 4. Start Development Servers

From the root directory:

```bash
npm run dev
```

This will start:
- Backend server on `http://localhost:3001`
- Frontend development server on `http://localhost:5173`

### 5. Create Your First Account

1. Open `http://localhost:5173` in your browser
2. Click "Sign up" to create an account
3. After registration, you'll be logged in automatically
4. Create a workspace
5. Create a page
6. Start editing!

## Troubleshooting

### Database Connection Error

**Error:** `Can't reach database server`

**Solution:**
- Make sure PostgreSQL is running
- Check your DATABASE_URL in `server/.env`
- Verify username and password are correct
- Ensure the database `notion_clone` exists

### Port Already in Use

**Error:** `Port 3001 already in use`

**Solution:**
- Change PORT in `server/.env` to a different port (e.g., 3002)
- Update CLIENT_URL in `server/.env` accordingly
- Or stop the process using port 3001

### Prisma Client Not Generated

**Error:** `Cannot find module '@prisma/client'`

**Solution:**
```bash
cd server
npm run prisma:generate
```

### Migration Errors

**Error:** Migration fails

**Solution:**
- Make sure the database exists
- Check DATABASE_URL is correct
- Try resetting the database (⚠️ deletes all data):
  ```bash
  cd server
  npx prisma migrate reset
  ```

## Next Steps

- Read the main [README.md](./README.md) for more information
- Check [DEPLOYMENT.md](./DEPLOYMENT.md) for production setup
- Explore the codebase to understand the architecture

## Development Tips

- Use Prisma Studio to view/edit database:
  ```bash
  cd server
  npm run prisma:studio
  ```
  Opens at `http://localhost:5555`

- Check server logs in the terminal running `npm run dev`
- Use browser DevTools to debug the frontend
- API endpoints are documented in `server/README.md`
