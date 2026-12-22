# WHM / cPanel External Database & Storage Setup

This guide explains how to connect the Next.js app (running on your VPS / Node.js server) to an external **WHM / cPanel MySQL/MariaDB database** and **WHM / cPanel file storage**.

---

## 1. External MySQL / MariaDB on WHM / cPanel

### Step A: Create the Database & User in cPanel
1. Log in to the target **cPanel** account.
2. Open **MySQL Databases** (or **Manage My Databases**).
3. Create a database (e.g. `cpaneluser_crown_db`).
4. Create a database user (e.g. `cpaneluser_dbuser`) with a strong password, and grant **ALL PRIVILEGES** on `cpaneluser_crown_db`.

### Step B: Whitelist Your VPS IP for Remote MySQL
1. In **cPanel → Remote MySQL** (or **Remote Database Access**), add your VPS server's public IPv4 address.
2. In **WHM → ConfigServer Security & Firewall (CSF)** (or server firewall), verify TCP port `3306` is open to your VPS IP.

### Step C: Configure `.env.local` on Your VPS
```env
MYSQL_HOST=your-whm-server-hostname-or-ip
MYSQL_PORT=3306
MYSQL_USER=cpaneluser_dbuser
MYSQL_PASSWORD=your-strong-password
MYSQL_DATABASE=cpaneluser_crown_db

# Enable if your WHM MySQL requires TLS (set reject_unauthorized=false for self-signed certs)
MYSQL_SSL=false
MYSQL_SSL_REJECT_UNAUTHORIZED=true

USE_MYSQL_CONTENT=true
```

### Step D: Seed Tables & Data
Run the seed script from the project root on your VPS (it automatically skips `CREATE DATABASE` so restricted cPanel MySQL users succeed):
```bash
npm run db:check
npm run db:seed
```

---

## 2. External Media Storage on WHM / cPanel

All admin image uploads (`/api/admin/upload/`, used by CKEditor, Blog featured images, and Menu items) support three external WHM/cPanel modes via `STORAGE_DRIVER`:

### Option A: `STORAGE_DRIVER=whm-http` (Recommended — Reliable Over HTTPS)
Uses a single lightweight PHP receiver script on your WHM/cPanel account so you don't need to expose FTP/SSH ports from your VPS.

1. Copy [`scripts/whm-upload.php`](scripts/whm-upload.php) to your cPanel account, e.g.:
   `/home/cpaneluser/public_html/media/upload.php` (or a subdomain like `https://media.yourdomain.com/upload.php`).
2. Edit the top of `upload.php` on cPanel:
   - Set `$UPLOAD_SECRET` to a long random string.
   - Set `$PUBLIC_BASE_URL` to e.g. `https://media.yourdomain.com/uploads`.
3. In `.env.local` on your VPS:
   ```env
   STORAGE_DRIVER=whm-http
   STORAGE_HTTP_ENDPOINT=https://media.yourdomain.com/upload.php
   STORAGE_HTTP_SECRET=same-long-random-secret
   STORAGE_PUBLIC_BASE_URL=https://media.yourdomain.com/uploads
   ```

### Option B: `STORAGE_DRIVER=sftp`
Uploads directly into your cPanel directory over SSH/SFTP (`port 22`, or your WHM custom SSH port).

```env
STORAGE_DRIVER=sftp
STORAGE_SFTP_HOST=your-whm-server-hostname-or-ip
STORAGE_SFTP_PORT=22
STORAGE_SFTP_USER=cpaneluser
STORAGE_SFTP_PASSWORD=your-ssh-password
# Or use an SSH key instead of password:
# STORAGE_SFTP_PRIVATE_KEY_PATH=/root/.ssh/whm_id_ed25519
STORAGE_SFTP_REMOTE_DIR=/home/cpaneluser/public_html/uploads
STORAGE_PUBLIC_BASE_URL=https://yourdomain.com/uploads
```

### Option C: `STORAGE_DRIVER=ftp` (FTP or FTPS)
Uses a cPanel FTP account (created in **cPanel → FTP Accounts** scoped directly to your uploads folder).

```env
STORAGE_DRIVER=ftp
STORAGE_FTP_HOST=ftp.yourdomain.com
STORAGE_FTP_PORT=21
STORAGE_FTP_USER=media@yourdomain.com
STORAGE_FTP_PASSWORD=your-ftp-password
STORAGE_FTP_SECURE=true
STORAGE_FTP_SECURE_REJECT_UNAUTHORIZED=false
STORAGE_FTP_REMOTE_DIR=/
STORAGE_PUBLIC_BASE_URL=https://yourdomain.com/uploads
```

---

## 3. Verify Both Connections
After setting `.env.local`, run:
```bash
npm run db:check
```
You can also check **Admin Dashboard → Overview** (`/admin/`) to confirm both **Database Target** and **Media Storage** status.
