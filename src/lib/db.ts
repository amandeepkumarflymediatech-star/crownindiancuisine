import mysql, {
  type Pool,
  type PoolOptions,
  type ResultSetHeader,
  type RowDataPacket,
} from "mysql2/promise";

declare global {
  var __crownMysqlPool: Pool | undefined;
}

export function isDatabaseConfigured(): boolean {
  if (process.env.DATABASE_URL?.trim()) return true;
  return Boolean(
    process.env.MYSQL_HOST?.trim() &&
      process.env.MYSQL_USER?.trim() &&
      process.env.MYSQL_DATABASE?.trim()
  );
}

function getMysqlSslOption(): PoolOptions["ssl"] {
  const raw = (process.env.MYSQL_SSL || "").trim().toLowerCase();
  if (raw !== "true" && raw !== "1" && raw !== "required") {
    return undefined;
  }
  const rejectUnauthorized =
    (process.env.MYSQL_SSL_REJECT_UNAUTHORIZED || "true").trim().toLowerCase() !==
    "false";
  return { rejectUnauthorized };
}

export function getMysqlTargetInfo(): {
  host: string;
  port: number;
  database: string;
  ssl: boolean;
} {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const ssl = Boolean(getMysqlSslOption());
  if (databaseUrl) {
    try {
      const parsed = new URL(databaseUrl);
      return {
        host: parsed.hostname || "remote",
        port: Number(parsed.port || "3306"),
        database: parsed.pathname.replace(/^\//, "") || "(from uri)",
        ssl: ssl || parsed.searchParams.has("ssl") || parsed.searchParams.has("sslaccept"),
      };
    } catch {
      return { host: "uri", port: 3306, database: "(from uri)", ssl };
    }
  }
  return {
    host: process.env.MYSQL_HOST?.trim() || "127.0.0.1",
    port: Number(process.env.MYSQL_PORT || "3306"),
    database: process.env.MYSQL_DATABASE?.trim() || "crown_indian_cuisine",
    ssl,
  };
}

export function getPool(): Pool {
  if (!isDatabaseConfigured()) {
    throw new Error("MYSQL_NOT_CONFIGURED");
  }

  if (!globalThis.__crownMysqlPool) {
    const databaseUrl = process.env.DATABASE_URL?.trim();
    const ssl = getMysqlSslOption();
    const connectionLimit = Math.min(
      Math.max(1, Number(process.env.MYSQL_POOL_LIMIT || "10") || 10),
      50
    );
    const connectTimeout = Math.max(
      1000,
      Number(process.env.MYSQL_CONNECT_TIMEOUT || "10000") || 10000
    );

    const common: PoolOptions = {
      waitForConnections: true,
      connectionLimit,
      queueLimit: 0,
      connectTimeout,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      ...(process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL?.trim().toLowerCase() ===
      "true"
        ? { allowPublicKeyRetrieval: true }
        : {}),
      ...(ssl ? { ssl } : {}),
    };

    if (databaseUrl) {
      globalThis.__crownMysqlPool = mysql.createPool({
        ...common,
        uri: databaseUrl,
      });
    } else {
      globalThis.__crownMysqlPool = mysql.createPool({
        ...common,
        host: process.env.MYSQL_HOST?.trim() || "127.0.0.1",
        port: Number(process.env.MYSQL_PORT || "3306"),
        user: process.env.MYSQL_USER?.trim() || "root",
        password: process.env.MYSQL_PASSWORD ?? "",
        database: process.env.MYSQL_DATABASE?.trim() || "crown_indian_cuisine",
      });
    }
  }

  return globalThis.__crownMysqlPool;
}

export interface NewInquiryRecord {
  variant: "contact" | "booking" | "catering" | "event";
  pageTitle: string;
  name: string;
  email: string;
  phone: string;
  date?: string | null;
  time?: string | null;
  guests?: string | null;
  message: string;
}

export interface InquiryRow extends RowDataPacket {
  id: number;
  variant: "contact" | "booking" | "catering" | "event";
  page_title: string;
  name: string;
  email: string;
  phone: string;
  preferred_date: string | null;
  preferred_time: string | null;
  guests: number | null;
  message: string;
  email_sent: number;
  status: "new" | "confirmed" | "archived";
  created_at: string;
}

export async function ensureInquiriesTable(): Promise<void> {
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS inquiries (
      id BIGINT NOT NULL AUTO_INCREMENT,
      variant ENUM('contact', 'booking', 'catering', 'event') NOT NULL DEFAULT 'contact',
      page_title VARCHAR(255) NOT NULL,
      name VARCHAR(191) NOT NULL,
      email VARCHAR(191) NOT NULL,
      phone VARCHAR(64) NOT NULL,
      preferred_date VARCHAR(64) NULL,
      preferred_time VARCHAR(64) NULL,
      guests INT NULL,
      message TEXT NOT NULL,
      email_sent TINYINT(1) NOT NULL DEFAULT 0,
      status ENUM('new', 'confirmed', 'archived') NOT NULL DEFAULT 'new',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      KEY idx_inquiries_variant_created (variant, created_at),
      KEY idx_inquiries_status (status),
      KEY idx_inquiries_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
}

export async function insertInquiry(input: NewInquiryRecord): Promise<number> {
  await ensureInquiriesTable();
  const pool = getPool();
  const parsedGuests =
    input.guests && /^\d+$/.test(input.guests.trim())
      ? Number(input.guests.trim())
      : null;

  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO inquiries
      (variant, page_title, name, email, phone, preferred_date, preferred_time, guests, message)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.variant,
      input.pageTitle,
      input.name,
      input.email,
      input.phone,
      input.date || null,
      input.time || null,
      parsedGuests,
      input.message,
    ]
  );
  return result.insertId;
}

export async function markInquiryEmailSent(id: number): Promise<void> {
  const pool = getPool();
  await pool.execute("UPDATE inquiries SET email_sent = 1 WHERE id = ?", [id]);
}

export async function listInquiries(limit = 50, variant?: string): Promise<InquiryRow[]> {
  await ensureInquiriesTable();
  const pool = getPool();
  const safeLimit = Math.min(Math.max(1, limit), 200);
  if (variant && ["contact", "booking", "catering", "event"].includes(variant)) {
    const [rows] = await pool.query<InquiryRow[]>(
      `SELECT * FROM inquiries WHERE variant = ? ORDER BY created_at DESC LIMIT ?`,
      [variant, safeLimit]
    );
    return rows;
  }
  const [rows] = await pool.query<InquiryRow[]>(
    `SELECT * FROM inquiries ORDER BY created_at DESC LIMIT ?`,
    [safeLimit]
  );
  return rows;
}
