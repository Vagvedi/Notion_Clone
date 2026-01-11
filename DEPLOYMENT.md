# Deployment Guide

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

## Setup Instructions

### 1. Clone and Install

```bash
# Install root dependencies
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
```sql
CREATE DATABASE notion_clone;
```

2. Configure environment variables in `server/.env`:
```env
PORT=3001
NODE_ENV=production
DATABASE_URL="postgresql://user:password@localhost:5432/notion_clone?schema=public"
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

3. Run Prisma migrations:
```bash
cd server
npm run prisma:generate
npm run prisma:migrate deploy
```

### 3. Build

```bash
# Build server
cd server
npm run build

# Build client
cd ../client
npm run build
```

### 4. Run Production Server

```bash
# From server directory
npm start
```

The server will run on port 3001 (or your configured PORT).

### 5. Serve Client

You can serve the client build files using:

- **Static hosting** (Vercel, Netlify, etc.) - Deploy the `client/dist` folder
- **Express static** - Add to server:
```javascript
app.use(express.static(path.join(__dirname, '../client/dist')));
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/dist/index.html'));
});
```

## Environment Variables

### Server (.env)
- `PORT` - Server port (default: 3001)
- `NODE_ENV` - Environment (development/production)
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `JWT_EXPIRES_IN` - JWT expiration time
- `CLIENT_URL` - Frontend URL for CORS

### Client (.env)
- `VITE_API_URL` - API URL (default: /api)

## Production Checklist

- [ ] Change JWT_SECRET to a strong random value
- [ ] Set NODE_ENV=production
- [ ] Configure proper CORS origins
- [ ] Set up SSL/HTTPS
- [ ] Configure database connection pooling
- [ ] Set up error logging and monitoring
- [ ] Configure rate limiting
- [ ] Set up backup strategy for database
- [ ] Review and update security headers

## Docker (Optional)

Create a `Dockerfile` for the server:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --only=production
COPY server/dist ./dist
COPY server/prisma ./prisma
RUN npx prisma generate
CMD ["node", "dist/index.js"]
```

## Troubleshooting

### Database Connection Issues
- Verify DATABASE_URL is correct
- Check PostgreSQL is running
- Verify network/firewall settings

### Migration Issues
- Ensure Prisma schema is up to date
- Run `prisma migrate reset` in development (⚠️ deletes data)
- Check migration files are valid

### Build Issues
- Clear node_modules and reinstall
- Check Node.js version matches requirements
- Verify all environment variables are set
