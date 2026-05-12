# FirmsData VDR — Step-by-Step Setup Guide

Follow these steps in order to get the project running locally.

---

## Step 1 — Install Node.js (if not installed)

Check if Node.js is installed:

```bash
node -v
```

You need **Node.js 18 or higher**. If not installed, download from:
👉 https://nodejs.org/en/download

---

## Step 2 — Navigate to the Project Folder

```bash
cd firmsdata-vdr
```

---

## Step 3 — Install Dependencies

```bash
npm install
```

This installs all packages including:
- Next.js 14
- better-sqlite3 (SQLite database)
- bcryptjs (password hashing)
- Tailwind CSS
- Recharts, Lucide React, etc.

> ⚠️ **Windows users**: If `better-sqlite3` fails to install, run this first:
> ```bash
> npm install --global windows-build-tools
> ```
> Then retry `npm install`.

---

## Step 4 — Create Environment File

Copy the example file:

```bash
# Windows (Command Prompt)
copy .env.local.example .env.local

# Windows (PowerShell)
Copy-Item .env.local.example .env.local

# Mac / Linux
cp .env.local.example .env.local
```

Open `.env.local` and set a secret key:

```env
AUTH_SECRET=firmsdata-super-secret-key-change-me
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> The `AUTH_SECRET` must be at least 32 characters. Use any random string.

---

## Step 5 — Seed the Database (Demo Data)

```bash
npm run db:seed
```

This will:
- Create the SQLite database at `data/vdr.db`
- Create a demo company
- Create two demo accounts:

| Email | Password | Role |
|-------|----------|------|
| `owner@firmsdata.com` | `Owner@1234` | Company Owner |
| `admin@firmsdata.com` | `Admin@1234` | Super Admin |

- Create a sample data room called **"IPO Filing 2025"**
- Create a sample folder called **"Finance"**

---

## Step 6 — Start the Development Server

```bash
npm run dev
```

You should see:

```
▲ Next.js 14.x.x
- Local:        http://localhost:3000
- Environments: .env.local
```

---

## Step 7 — Open the App

Open your browser and go to:

👉 **http://localhost:3000**

You will be redirected to the login page.

---

## Step 8 — Login

Use one of the demo accounts:

**Super Admin (recommended to start):**
- Email: `admin@firmsdata.com`
- Password: `Admin@1234`

**Company Owner:**
- Email: `owner@firmsdata.com`
- Password: `Owner@1234`

---

## Step 9 — Explore the App

After login, you can:

1. **Dashboard** — View stats, recent activity, storage usage
2. **Data Rooms** → Click "IPO Filing 2025" → Browse folders
3. **Add Folder** → Create a new folder inside the data room
4. **Upload Files** → Click into a folder, then click "Upload"
5. **Q&A** → Submit a question, then answer it as admin
6. **Users** → Invite a new user via email
7. **Audit Logs** → View all activity, export as CSV
8. **Analytics** → View charts of platform activity
9. **Settings** → Configure watermarks, upload NDA

---

## Step 10 — Register a New Company (Optional)

Go to: **http://localhost:3000/register**

Fill in:
- Full name
- Company name
- Work email
- Password (min 8 chars, must include uppercase)

This creates a new company with a Super Admin account.

---

## Invite a User (Optional)

1. Go to **Users** page
2. Click **Invite User**
3. Enter email, select data room and role
4. Click **Send Invitation**
5. Check the terminal — the invite URL is printed there (no email server needed in dev):

```
[INVITE] user@example.com → http://localhost:3000/invite/accept?token=xxxx
```

6. Open that URL in a browser to complete registration

---

## Build for Production

```bash
npm run build
npm start
```

---

## Folder Structure After Setup

```
firmsdata-vdr/
├── data/
│   ├── vdr.db          ← SQLite database (auto-created)
│   └── uploads/        ← Uploaded files (auto-created)
├── src/
├── package.json
├── .env.local          ← Your environment variables
└── ...
```

---

## Common Issues

### Port 3000 already in use

```bash
# Use a different port
npm run dev -- -p 3001
```

### Database not found / seed fails

Make sure you are inside the `firmsdata-vdr` folder:

```bash
cd firmsdata-vdr
npm run db:seed
```

### better-sqlite3 build error on Windows

```bash
npm install --global windows-build-tools
npm install
```

### Login not working after seed

Make sure `.env.local` exists with `AUTH_SECRET` set. Without it, JWT signing fails silently.

---

## Quick Reference

| Command | What it does |
|---------|-------------|
| `npm install` | Install all dependencies |
| `npm run db:seed` | Create database + demo data |
| `npm run dev` | Start dev server at localhost:3000 |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Check for code issues |
