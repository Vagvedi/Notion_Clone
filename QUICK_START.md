# Quick Start - Notion Clone

Get up and running in 5 minutes!

## 1. Install Dependencies

```bash
npm install
cd server && npm install
cd ../client && npm install
cd ..
```

## 2. Set Up Database

Create `server/.env`:
```env
DATABASE_URL="postgresql://user:pass@localhost:5432/notion_clone"
JWT_SECRET="change-this-to-a-random-string-min-32-chars"
PORT=3001
CLIENT_URL=http://localhost:5173
```

## 3. Initialize Database

```bash
cd server
npm run prisma:generate
npm run prisma:migrate
cd ..
```

## 4. Start Development

```bash
npm run dev
```

Visit `http://localhost:5173` and create an account!

## 🎉 You're Ready!

The app includes:
- ✅ User authentication
- ✅ Workspace management
- ✅ Page editor with blocks
- ✅ Drag & drop
- ✅ Auto-save
- ✅ Dark mode
- ✅ Markdown export

For detailed setup, see [SETUP.md](./SETUP.md)
