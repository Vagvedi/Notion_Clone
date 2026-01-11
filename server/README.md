# Notion Clone - Server

Express backend API for the Notion Clone application.

## Features

- 🚀 Express.js with TypeScript
- 🗄️ PostgreSQL with Prisma ORM
- 🔐 JWT authentication
- 👥 Role-based access control (Owner, Editor, Viewer)
- 📄 RESTful API
- ✅ Input validation with express-validator
- 🔒 Secure password hashing with bcrypt

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your database URL and JWT secret
```

3. Set up the database:
```bash
npm run prisma:generate
npm run prisma:migrate
```

4. Run the server:
```bash
npm run dev
```

The API will be available at `http://localhost:3001`

## Database Schema

The schema includes:
- **Users** - Authentication and user data
- **Workspaces** - Top-level containers
- **WorkspaceMembers** - Workspace membership with roles
- **Pages** - Hierarchical page structure
- **Blocks** - Content blocks within pages

## API Routes

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `GET /api/workspaces` - Get user workspaces
- `POST /api/workspaces` - Create workspace
- `GET /api/pages/:id` - Get page with blocks
- `POST /api/pages` - Create page
- `PUT /api/pages/:id` - Update page
- `DELETE /api/pages/:id` - Delete page
- `POST /api/blocks` - Create block
- `PUT /api/blocks/:id` - Update block
- `DELETE /api/blocks/:id` - Delete block
- `POST /api/blocks/batch` - Batch update blocks
