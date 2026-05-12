# FirmsData VDR — Virtual Data Room

A secure, enterprise-grade Virtual Data Room built with **Next.js 14**, **SQLite** (better-sqlite3), and **Tailwind CSS**.

## Features

- 🔐 **5 User Roles**: Company Owner, Super Admin, Admin, Sub Admin, External User
- 📁 **Data Rooms & Document Management**: Hierarchical folders, drag-and-drop upload, version control
- 🔍 **Q&A System**: Structured questions and answers with status tracking
- 👥 **User Management**: Invite users via email, role-based access control
- 📊 **Analytics Dashboard**: Activity charts, storage monitoring, audit logs
- 🔖 **Bookmarks**: Save frequently accessed folders and documents
- 🔔 **Notifications**: Real-time alerts for important events
- 🛡️ **Audit Logs**: Complete activity tracking with CSV export
- 💧 **Watermark Configuration**: Customizable document watermarks
- 📄 **NDA Management**: Upload and track NDA acceptances

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React 18, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: SQLite (better-sqlite3)
- **Auth**: JWT sessions with bcrypt password hashing
- **File Upload**: react-dropzone
- **Forms**: react-hook-form
- **Charts**: Recharts
- **Icons**: Lucide React

## Prerequisites

- Node.js 18+ and npm
- Windows/Linux/macOS

## Installation

### 1. Clone and Install

```bash
cd firmsdata-vdr
npm install
```

### 2. Environment Setup

Copy the example environment file:

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
# Auth Secret (generate a random 32-character string)
AUTH_SECRET=your-32-char-random-secret-key-here

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Initialize Database

The database will be automatically created on first run. To seed demo data:

```bash
npm run db:seed
```

This creates:
- **Company Owner**: `owner@firmsdata.com` / `Owner@1234`
- **Super Admin**: `admin@firmsdata.com` / `Admin@1234`
- Demo company with 10GB storage, 50 user limit
- Sample data room and folder

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
firmsdata-vdr/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── (auth)/            # Auth pages (login, register, etc.)
│   │   ├── (dashboard)/       # Protected dashboard pages
│   │   ├── api/               # API routes
│   │   ├── globals.css        # Global styles
│   │   └── layout.jsx         # Root layout
│   ├── components/            # React components
│   │   ├── analytics/         # Charts and analytics
│   │   ├── auth/              # Auth layouts
│   │   ├── dashboard/         # Dashboard widgets
│   │   ├── documents/         # Document management
│   │   ├── layout/            # Sidebar, TopBar
│   │   ├── qa/                # Q&A interface
│   │   ├── rooms/             # Data room components
│   │   ├── settings/          # Settings forms
│   │   └── users/             # User management
│   ├── lib/
│   │   ├── db/
│   │   │   ├── index.js       # SQLite database setup
│   │   │   └── seed.js        # Seed script
│   │   ├── auth.js            # JWT session management
│   │   └── utils.js           # Utility functions
│   └── middleware.js          # Auth middleware
├── data/                      # SQLite database & uploads (auto-created)
│   ├── vdr.db                 # SQLite database file
│   └── uploads/               # Uploaded documents
├── package.json
├── next.config.js
├── tailwind.config.js
└── jsconfig.json
```

## Database Schema

The SQLite database includes:

- **companies** — Company records
- **subscriptions** — Storage and user limits
- **users** — User accounts with bcrypt passwords
- **sessions** — JWT session tokens
- **data_rooms** — Secure workspaces
- **folders** — Hierarchical folder structure
- **documents** — File metadata and paths
- **groups** — User groups for permissions
- **group_members** — Group membership
- **invitations** — Email invitations with tokens
- **questions** / **answers** — Q&A system
- **bookmarks** — User bookmarks
- **audit_logs** — Activity tracking
- **notifications** — User notifications
- **watermark_configs** — Watermark settings
- **ndas** / **nda_acceptances** — NDA management

## User Roles & Permissions

| Role | Permissions |
|------|-------------|
| **Company Owner** | Full platform access, manage subscriptions, view all companies |
| **Super Admin** | Manage data rooms, users, groups, documents, Q&A, analytics |
| **Admin** | Manage data rooms, users, documents, Q&A (limited scope) |
| **Sub Admin** | Upload documents, manage groups (as assigned) |
| **External User** | View/download documents (as permitted), ask questions |

## API Routes

### Authentication
- `POST /api/auth/login` — Login with email/password
- `POST /api/auth/register` — Register new company + super admin
- `POST /api/auth/logout` — Logout and clear session

### Data Rooms
- `POST /api/rooms` — Create data room
- `GET /api/folders?room_id=...&parent_id=...` — List folders
- `POST /api/folders` — Create folder
- `GET /api/documents?folder_id=...` — List documents
- `POST /api/documents/upload` — Upload document
- `GET /api/documents/[id]/download` — Download document
- `DELETE /api/documents/[id]` — Soft delete document

### Q&A
- `POST /api/qa/questions` — Submit question
- `POST /api/qa/questions/[id]/answer` — Answer question

### Users
- `POST /api/invitations/send` — Send user invitation
- `POST /api/invitations/accept` — Accept invitation
- `DELETE /api/users/[id]` — Deactivate user

### Audit & Analytics
- `GET /api/audit-logs/export` — Export audit logs as CSV
- `GET /api/notifications/unread-count` — Get unread notification count

### Bookmarks
- `POST /api/bookmarks` — Toggle bookmark

## Scripts

```bash
# Development
npm run dev          # Start dev server on http://localhost:3000

# Production
npm run build        # Build for production
npm start            # Start production server

# Database
npm run db:seed      # Seed demo data

# Linting
npm run lint         # Run ESLint
```

## Default Demo Accounts

After running `npm run db:seed`:

| Email | Password | Role |
|-------|----------|------|
| owner@firmsdata.com | Owner@1234 | Company Owner |
| admin@firmsdata.com | Admin@1234 | Super Admin |

## File Upload Storage

Uploaded documents are stored in:
```
data/uploads/{room_id}/{folder_id}/{file_id}_{filename}
```

File metadata (name, size, mime type, path) is stored in the `documents` table.

## Security Features

- ✅ **Bcrypt password hashing** (10 rounds)
- ✅ **JWT session tokens** with expiration
- ✅ **HTTP-only cookies** for session storage
- ✅ **Role-based access control** at API level
- ✅ **SQL injection protection** via prepared statements
- ✅ **File upload validation** and sanitization
- ✅ **Audit logging** for all critical actions
- ✅ **Session timeout** after 7 days

## Production Deployment

### Environment Variables

Set these in production:

```env
AUTH_SECRET=<strong-random-32-char-secret>
NEXT_PUBLIC_APP_URL=https://yourdomain.com
NODE_ENV=production
```

### Database Backup

SQLite database is a single file at `data/vdr.db`. Back it up regularly:

```bash
# Backup
cp data/vdr.db data/vdr.db.backup

# Restore
cp data/vdr.db.backup data/vdr.db
```

### Recommended: Migrate to PostgreSQL

For production at scale, migrate from SQLite to PostgreSQL:
1. Export schema and data from SQLite
2. Update `src/lib/db/index.js` to use `pg` or Prisma
3. Update all queries to use PostgreSQL syntax

## Troubleshooting

### Database locked error
SQLite doesn't handle high concurrency well. For production, use PostgreSQL.

### File upload fails
Check that `data/uploads/` directory is writable:
```bash
mkdir -p data/uploads
chmod 755 data/uploads
```

### Session expires immediately
Ensure `AUTH_SECRET` is set in `.env.local` and is at least 32 characters.

### Better-sqlite3 installation fails
On Windows, you may need to install build tools:
```bash
npm install --global windows-build-tools
```

## License

Proprietary — All rights reserved.

## Support

For issues or questions, contact: support@firmsdata.com
