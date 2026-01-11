# Notion Clone - Productivity App

A full-stack Notion-like productivity application built with modern technologies.

## Tech Stack

### Frontend
- Vite + React + TypeScript
- Tailwind CSS
- Zustand for state management
- TipTap for rich-text editing
- React DnD for drag & drop

### Backend
- Node.js + Express
- PostgreSQL with Prisma ORM
- JWT authentication
- REST API

## Features

- ✅ User authentication (signup/login)
- ✅ Workspace management
- ✅ Infinite page nesting (tree structure)
- ✅ Block-based editor with slash commands
- ✅ Drag & drop block reordering
- ✅ Auto-save with debouncing
- ✅ Dark/light mode
- ✅ Role-based access control
- ✅ Markdown export

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   cd server && npm install
   cd ../client && npm install
   ```

3. Set up environment variables:
   - Copy `server/.env.example` to `server/.env` and configure
   - Copy `client/.env.example` to `client/.env` if needed

4. Set up the database:
   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```

5. Run the development servers:
   ```bash
   npm run dev
   ```

The server will run on `http://localhost:3001` and the client on `http://localhost:5173`

## Project Structure

```
/client          - Frontend React application
/server          - Backend Express API
/server/prisma   - Database schema and migrations
```

## API Documentation

The API follows REST conventions. All endpoints require authentication (except auth routes).

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/workspaces` - Get user workspaces
- `POST /api/workspaces` - Create workspace
- `GET /api/pages/:id` - Get page with blocks
- `POST /api/pages` - Create page
- `PUT /api/pages/:id` - Update page
- `PUT /api/blocks/:id` - Update block
- `POST /api/blocks` - Create block
- `DELETE /api/blocks/:id` - Delete block

## License

MIT
