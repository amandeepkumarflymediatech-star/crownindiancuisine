import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

async function checkMysql() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const host = process.env.MYSQL_HOST?.trim();
  const user = process.env.MYSQL_USER?.trim();
  const database = process.env.MYSQL_DATABASE?.trim();

  if (!databaseUrl && (!host || !user || !database)) {
    console.log("MySQL: NOT CONFIGURED (running in static JSON fallback mode)");
    return;
  }

  const sslEnabled = ["true", "1", "required"].includes(
    (process.env.MYSQL_SSL || "").trim().toLowerCase()
  );
  const rejectUnauthorized =
    (process.env.MYSQL_SSL_REJECT_UNAUTHORIZED || "true").trim().toLowerCase() !==
    "false";
  const allowPublicKeyRetrieval =
    (process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL || "").trim().toLowerCase() ===
    "true";

  const baseConfig = databaseUrl
    ? {
        uri: databaseUrl,
        connectTimeout: 10000,
        ...(allowPublicKeyRetrieval ? { allowPublicKeyRetrieval: true } : {}),
        ...(sslEnabled ? { ssl: { rejectUnauthorized } } : {}),
      }
    : {
        host,
        port: Number(process.env.MYSQL_PORT || "3306"),
        user,
        password: process.env.MYSQL_PASSWORD ?? "",
        database,
        connectTimeout: 10000,
        ...(allowPublicKeyRetrieval ? { allowPublicKeyRetrieval: true } : {}),
        ...(sslEnabled ? { ssl: { rejectUnauthorized } } : {}),
      };

  let conn;
  try {
    conn = await mysql.createConnection(baseConfig);
  } catch (err) {
    if (
      !databaseUrl &&
      err &&
      (err.code === "ER_DBACCESS_DENIED_ERROR" || err.errno === 1044)
    ) {
      // Auth succeeded, but user has no access to the specified database.
      const probe = await mysql.createConnection({
        ...baseConfig,
        database: undefined,
      });
      try {
        const [dbs] = await probe.query("SHOW DATABASES");
        const visible = dbs
          .map((d) => Object.values(d)[0])
          .filter((name) => !["information_schema", "performance_schema"].includes(name));
        console.error(
          `MySQL: Auth succeeded for '${user}', but no access to '${database}'. Visible databases: ${
            visible.length ? visible.join(", ") : "(none — assign user to database in cPanel -> MySQL Databases)"
          }`
        );
      } finally {
        await probe.end();
      }
    }
    throw err;
  }

  try {
    const [[row]] = await conn.query("SELECT VERSION() AS version, DATABASE() AS db");
    const [tables] = await conn.query("SHOW TABLES");
    console.log(
      `MySQL: CONNECTED (${row.version} | db=${row.db} | tables=${tables.length})`
    );
  } finally {
    await conn.end();
  }
}

async function checkStorage() {
  const driver = (process.env.STORAGE_DRIVER || "local").trim().toLowerCase();
  if (driver === "local") {
    console.log("Storage: local (public/media/uploads)");
    return;
  }

  if (driver === "sftp") {
    const { default: SftpClient } = await import("ssh2-sftp-client");
    const sftp = new SftpClient();
    const privateKey = process.env.STORAGE_SFTP_PRIVATE_KEY?.trim()
      ? process.env.STORAGE_SFTP_PRIVATE_KEY.trim().replace(/\\n/g, "\n")
      : process.env.STORAGE_SFTP_PRIVATE_KEY_PATH?.trim()
      ? fs.readFileSync(process.env.STORAGE_SFTP_PRIVATE_KEY_PATH.trim(), "utf8")
      : undefined;

    await sftp.connect({
      host: process.env.STORAGE_SFTP_HOST?.trim(),
      port: Number(process.env.STORAGE_SFTP_PORT || "22") || 22,
      username: process.env.STORAGE_SFTP_USER?.trim(),
      ...(process.env.STORAGE_SFTP_PASSWORD
        ? { password: process.env.STORAGE_SFTP_PASSWORD }
        : {}),
      ...(privateKey ? { privateKey } : {}),
      readyTimeout: 10000,
    });
    try {
      const remoteDir = process.env.STORAGE_SFTP_REMOTE_DIR?.trim() || "/";
      const exists = await sftp.exists(remoteDir);
      console.log(
        `Storage (SFTP): CONNECTED (${process.env.STORAGE_SFTP_HOST} | dir=${remoteDir} | exists=${Boolean(exists)})`
      );
    } finally {
      await sftp.end();
    }
    return;
  }

  if (driver === "ftp") {
    const { Client } = await import("basic-ftp");
    const client = new Client(10000);
    const secure =
      (process.env.STORAGE_FTP_SECURE || "false").trim().toLowerCase() === "true";
    const rejectUnauthorized =
      (process.env.STORAGE_FTP_SECURE_REJECT_UNAUTHORIZED || "false")
        .trim()
        .toLowerCase() !== "false";
    try {
      await client.access({
        host: process.env.STORAGE_FTP_HOST?.trim(),
        port: Number(process.env.STORAGE_FTP_PORT || "21") || 21,
        user: process.env.STORAGE_FTP_USER?.trim(),
        password: process.env.STORAGE_FTP_PASSWORD ?? "",
        secure,
        secureOptions: secure ? { rejectUnauthorized } : undefined,
      });
      await client.ensureDir(process.env.STORAGE_FTP_REMOTE_DIR?.trim() || "/");
      console.log(`Storage (FTP): CONNECTED (${process.env.STORAGE_FTP_HOST})`);
    } finally {
      client.close();
    }
    return;
  }

  if (driver === "whm-http") {
    const endpoint = process.env.STORAGE_HTTP_ENDPOINT?.trim();
    if (!endpoint) throw new Error("STORAGE_HTTP_ENDPOINT is not set.");
    const res = await fetch(endpoint, { method: "GET", signal: AbortSignal.timeout(10000) });
    const data = await res.json();
    console.log(`Storage (WHM HTTP): REACHABLE (${endpoint} | ok=${Boolean(data.ok)})`);
    return;
  }

  console.log(`Storage: unknown driver "${driver}"`);
}

async function main() {
  const root = process.cwd();
  loadEnvFile(path.join(root, ".env.local"));
  loadEnvFile(path.join(root, ".env"));

  let failed = false;
  try {
    await checkMysql();
  } catch (err) {
    failed = true;
    console.error("MySQL: FAILED ->", err instanceof Error ? err.message : err);
  }

  try {
    await checkStorage();
  } catch (err) {
    failed = true;
    console.error("Storage: FAILED ->", err instanceof Error ? err.message : err);
  }

  if (failed) process.exit(1);
}

main();
