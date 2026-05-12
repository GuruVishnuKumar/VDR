# Troubleshooting Guide

## Installation Issues

### ❌ `better-sqlite3` fails to install on Windows

**Error:**
```
gyp ERR! build error
gyp ERR! stack Error: `C:\Program Files\MSBuild\...` failed with exit code: 1
```

**Solution:**
```bash
npm install --global windows-build-tools
npm install
```

Or use Node.js 18 LTS which has better native module support.

---

### ❌ `npm install` fails with permission error

**Solution (Mac/Linux):**
```bash
sudo chown -R $(whoami) ~/.npm
npm install
```

**Solution (Windows):**
Run Command Prompt or PowerShell as Administrator.

---

## Database Issues

### ❌ Database file not created

**Check:**
```bash
ls data/vdr.db    # Mac/Linux
dir data\vdr.db   # Windows
```

**Solution:**
```bash
npm run db:seed
```

If it still fails, manually create the folder:
```bash
mkdir data
npm run db:seed
```

---

### ❌ `SQLITE_BUSY: database is locked`

**Cause:** Another process is using the database.

**Solution:**
1. Stop all running `npm run dev` processes
2. Delete lock files:
   ```bash
   rm data/vdr.db-shm data/vdr.db-wal
   ```
3. Restart the server

---

### ❌ Seed script fails with "table already exists"

**Solution:** Database already seeded. To reset:
```bash
rm data/vdr.db
npm run db:seed
```

---

## Login Issues

### ❌ Login fails with "Invalid credentials"

**Check:**
1. Did you run `npm run db:seed`?
2. Are you using the correct credentials?
   - `admin@firmsdata.com` / `Admin@1234`
   - `owner@firmsdata.com` / `Owner@1234`

**Solution:**
```bash
rm data/vdr.db
npm run db:seed
```

---

### ❌ Login succeeds but immediately redirects back to login

**Cause:** `AUTH_SECRET` not set or too short.

**Solution:**
1. Check `.env.local` exists
2. Ensure `AUTH_SECRET` is at least 32 characters:
   ```env
   AUTH_SECRET=firmsdata-super-secret-key-change-me-to-something-random
   ```
3. Restart the server

---

### ❌ Session expires immediately

**Cause:** Cookie not being set (HTTPS issue or browser blocking).

**Solution:**
1. Use `http://localhost:3000` (not `127.0.0.1`)
2. Clear browser cookies
3. Try incognito/private mode
4. Check browser console for cookie errors

---

## File Upload Issues

### ❌ Upload fails with "ENOENT: no such file or directory"

**Cause:** Upload directory doesn't exist.

**Solution:**
```bash
mkdir -p data/uploads
```

The app should auto-create this, but manual creation works too.

---

### ❌ Upload succeeds but download fails

**Check:**
1. File exists in `data/uploads/{room_id}/{folder_id}/`
2. File permissions are readable

**Solution:**
```bash
# Mac/Linux
chmod -R 755 data/uploads

# Windows
# Right-click data/uploads → Properties → Security → Edit → Allow Full Control
```

---

## Development Server Issues

### ❌ Port 3000 already in use

**Error:**
```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solution:**
```bash
# Use a different port
npm run dev -- -p 3001
```

Or kill the process using port 3000:
```bash
# Mac/Linux
lsof -ti:3000 | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

---

### ❌ Changes not reflecting (hot reload not working)

**Solution:**
1. Stop the server (Ctrl+C)
2. Delete `.next` folder:
   ```bash
   rm -rf .next    # Mac/Linux
   rmdir /s .next  # Windows
   ```
3. Restart: `npm run dev`

---

### ❌ `Module not found` errors

**Solution:**
```bash
rm -rf node_modules package-lock.json
npm install
```

---

## Build Issues

### ❌ `npm run build` fails

**Common causes:**
1. Missing environment variables
2. Syntax errors in code
3. Import errors

**Solution:**
1. Check the error message carefully
2. Ensure `.env.local` exists
3. Run `npm run lint` to find code issues

---

## Browser Issues

### ❌ Styles not loading (page looks broken)

**Solution:**
1. Hard refresh: `Ctrl+Shift+R` (Windows/Linux) or `Cmd+Shift+R` (Mac)
2. Clear browser cache
3. Check browser console for CSS errors

---

### ❌ "Hydration failed" error in console

**Cause:** Server-rendered HTML doesn't match client-side React.

**Solution:**
1. Check for invalid HTML nesting (e.g., `<div>` inside `<p>`)
2. Ensure no `useEffect` that modifies DOM on mount
3. Restart dev server

---

## API Issues

### ❌ API route returns 401 Unauthorized

**Cause:** Not logged in or session expired.

**Solution:**
1. Log out and log back in
2. Check `AUTH_SECRET` is set in `.env.local`
3. Clear cookies and retry

---

### ❌ API route returns 500 Internal Server Error

**Check:**
1. Browser console for error details
2. Terminal where `npm run dev` is running for server logs

**Solution:**
1. Check the API route file for syntax errors
2. Ensure database is accessible
3. Check file permissions

---

## Performance Issues

### ❌ App is slow / database queries are slow

**Cause:** SQLite is single-threaded and not optimized for high concurrency.

**Solution for Production:**
Migrate to PostgreSQL:
1. Export data from SQLite
2. Set up PostgreSQL database
3. Update `src/lib/db/index.js` to use `pg` library
4. Update queries to PostgreSQL syntax

---

## Still Having Issues?

1. **Check the logs:**
   - Browser console (F12)
   - Terminal where `npm run dev` is running

2. **Search for the error:**
   - Copy the exact error message
   - Search on Google or Stack Overflow

3. **Reset everything:**
   ```bash
   rm -rf node_modules package-lock.json .next data
   npm install
   npm run db:seed
   npm run dev
   ```

4. **Contact support:**
   - Email: support@firmsdata.com
   - Include: error message, OS, Node version (`node -v`)
