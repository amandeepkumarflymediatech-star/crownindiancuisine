import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

export type StorageDriver = "local" | "sftp" | "ftp" | "whm-http";

export interface UploadStorageInput {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  ext: string;
}

export interface UploadStorageResult {
  url: string;
  driver: StorageDriver;
  remotePath: string;
}

export interface StorageStatusSummary {
  driver: StorageDriver;
  configured: boolean;
  publicBaseUrl: string;
  target: string;
  warning?: string;
}

export function getStorageDriver(): StorageDriver {
  const raw = (process.env.STORAGE_DRIVER || "local").trim().toLowerCase();
  if (raw === "sftp" || raw === "ftp" || raw === "whm-http" || raw === "local") {
    return raw;
  }
  return "local";
}

function normalizePublicBaseUrl(raw?: string): string {
  return (raw || "").trim().replace(/\/+$/, "");
}

function sanitizeFileName(originalName: string, ext: string): string {
  const baseName =
    path
      .basename(originalName, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "") || "image";
  return `${baseName}-${Date.now()}${ext.toLowerCase()}`;
}

function buildDateSegment(): { year: string; month: string } {
  const now = new Date();
  return {
    year: String(now.getFullYear()),
    month: String(now.getMonth() + 1).padStart(2, "0"),
  };
}

function joinPosix(...parts: string[]): string {
  const cleaned = parts
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p, idx) => (idx === 0 ? p.replace(/\/+$/, "") : p.replace(/^\/+|\/+$/g, "")));
  return cleaned.join("/") || "/";
}

export function getStorageStatusSummary(): StorageStatusSummary {
  const driver = getStorageDriver();
  const publicBaseUrl = normalizePublicBaseUrl(process.env.STORAGE_PUBLIC_BASE_URL);

  if (driver === "sftp") {
    const host = process.env.STORAGE_SFTP_HOST?.trim() || "";
    const user = process.env.STORAGE_SFTP_USER?.trim() || "";
    const remoteDir = process.env.STORAGE_SFTP_REMOTE_DIR?.trim() || "";
    const hasAuth = Boolean(
      process.env.STORAGE_SFTP_PASSWORD?.trim() ||
        process.env.STORAGE_SFTP_PRIVATE_KEY?.trim() ||
        process.env.STORAGE_SFTP_PRIVATE_KEY_PATH?.trim()
    );
    const configured = Boolean(host && user && remoteDir && publicBaseUrl && hasAuth);
    return {
      driver,
      configured,
      publicBaseUrl: publicBaseUrl || "(not set)",
      target: host ? `${user || "?"}@${host}:${process.env.STORAGE_SFTP_PORT || "22"}${remoteDir}` : "(not set)",
      ...(configured ? {} : { warning: "Missing required STORAGE_SFTP_* or STORAGE_PUBLIC_BASE_URL env vars." }),
    };
  }

  if (driver === "ftp") {
    const host = process.env.STORAGE_FTP_HOST?.trim() || "";
    const user = process.env.STORAGE_FTP_USER?.trim() || "";
    const pass = process.env.STORAGE_FTP_PASSWORD ?? "";
    const remoteDir = process.env.STORAGE_FTP_REMOTE_DIR?.trim() || "";
    const configured = Boolean(host && user && pass && remoteDir && publicBaseUrl);
    return {
      driver,
      configured,
      publicBaseUrl: publicBaseUrl || "(not set)",
      target: host ? `${user || "?"}@${host}:${process.env.STORAGE_FTP_PORT || "21"}${remoteDir}` : "(not set)",
      ...(configured ? {} : { warning: "Missing required STORAGE_FTP_* or STORAGE_PUBLIC_BASE_URL env vars." }),
    };
  }

  if (driver === "whm-http") {
    const endpoint = process.env.STORAGE_HTTP_ENDPOINT?.trim() || "";
    const secret = process.env.STORAGE_HTTP_SECRET?.trim() || "";
    const configured = Boolean(endpoint && secret);
    return {
      driver,
      configured,
      publicBaseUrl: publicBaseUrl || "(from endpoint response)",
      target: endpoint || "(not set)",
      ...(configured ? {} : { warning: "Missing STORAGE_HTTP_ENDPOINT or STORAGE_HTTP_SECRET." }),
    };
  }

  return {
    driver: "local",
    configured: true,
    publicBaseUrl: "/media/uploads",
    target: process.env.UPLOAD_DIR?.trim() || "public/media/uploads",
  };
}

async function uploadToLocal(
  input: UploadStorageInput,
  year: string,
  month: string,
  fileName: string
): Promise<UploadStorageResult> {
  const customRoot = process.env.UPLOAD_DIR?.trim();
  const baseDir = customRoot
    ? path.resolve(customRoot)
    : path.join(process.cwd(), "public", "media", "uploads");
  const absDir = path.join(baseDir, year, month);
  await fs.mkdir(absDir, { recursive: true });
  await fs.writeFile(path.join(absDir, fileName), input.buffer);

  const publicUrl = `/media/uploads/${year}/${month}/${fileName}`;
  return {
    url: publicUrl,
    driver: "local",
    remotePath: path.join(absDir, fileName),
  };
}

async function resolveSftpPrivateKey(): Promise<string | undefined> {
  const inlineKey = process.env.STORAGE_SFTP_PRIVATE_KEY?.trim();
  if (inlineKey) {
    return inlineKey.replace(/\\n/g, "\n");
  }
  const keyPath = process.env.STORAGE_SFTP_PRIVATE_KEY_PATH?.trim();
  if (keyPath) {
    return fs.readFile(keyPath, "utf8");
  }
  return undefined;
}

async function uploadToSftp(
  input: UploadStorageInput,
  year: string,
  month: string,
  fileName: string
): Promise<UploadStorageResult> {
  const host = process.env.STORAGE_SFTP_HOST?.trim();
  const port = Number(process.env.STORAGE_SFTP_PORT || "22") || 22;
  const username = process.env.STORAGE_SFTP_USER?.trim();
  const password = process.env.STORAGE_SFTP_PASSWORD;
  const privateKey = await resolveSftpPrivateKey();
  const remoteBase = process.env.STORAGE_SFTP_REMOTE_DIR?.trim();
  const publicBaseUrl = normalizePublicBaseUrl(process.env.STORAGE_PUBLIC_BASE_URL);

  if (!host || !username || !remoteBase || !publicBaseUrl || (!password && !privateKey)) {
    throw new Error(
      "Incomplete SFTP storage config. Set STORAGE_SFTP_HOST, STORAGE_SFTP_USER, STORAGE_SFTP_REMOTE_DIR, STORAGE_PUBLIC_BASE_URL, and password/key."
    );
  }

  const { default: SftpClient } = await import("ssh2-sftp-client");
  const sftp = new SftpClient();
  const remoteDir = joinPosix(remoteBase, year, month);
  const remotePath = joinPosix(remoteDir, fileName);

  try {
    await sftp.connect({
      host,
      port,
      username,
      ...(password ? { password } : {}),
      ...(privateKey ? { privateKey } : {}),
      readyTimeout: 15000,
    });
    await sftp.mkdir(remoteDir, true);
    await sftp.put(input.buffer, remotePath);
  } finally {
    await sftp.end().catch(() => {});
  }

  return {
    url: `${publicBaseUrl}/${year}/${month}/${fileName}`,
    driver: "sftp",
    remotePath,
  };
}

async function uploadToFtp(
  input: UploadStorageInput,
  year: string,
  month: string,
  fileName: string
): Promise<UploadStorageResult> {
  const host = process.env.STORAGE_FTP_HOST?.trim();
  const port = Number(process.env.STORAGE_FTP_PORT || "21") || 21;
  const user = process.env.STORAGE_FTP_USER?.trim();
  const password = process.env.STORAGE_FTP_PASSWORD ?? "";
  const remoteBase = process.env.STORAGE_FTP_REMOTE_DIR?.trim();
  const publicBaseUrl = normalizePublicBaseUrl(process.env.STORAGE_PUBLIC_BASE_URL);
  const secure =
    (process.env.STORAGE_FTP_SECURE || "false").trim().toLowerCase() === "true";
  const rejectUnauthorized =
    (process.env.STORAGE_FTP_SECURE_REJECT_UNAUTHORIZED || "false")
      .trim()
      .toLowerCase() !== "false";

  if (!host || !user || !password || !remoteBase || !publicBaseUrl) {
    throw new Error(
      "Incomplete FTP storage config. Set STORAGE_FTP_HOST, STORAGE_FTP_USER, STORAGE_FTP_PASSWORD, STORAGE_FTP_REMOTE_DIR, and STORAGE_PUBLIC_BASE_URL."
    );
  }

  const { Client } = await import("basic-ftp");
  const client = new Client(15000);
  const remoteDir = joinPosix(remoteBase, year, month);
  const remotePath = joinPosix(remoteDir, fileName);

  try {
    await client.access({
      host,
      port,
      user,
      password,
      secure,
      secureOptions: secure ? { rejectUnauthorized } : undefined,
    });
    await client.ensureDir(remoteDir);
    await client.uploadFrom(Readable.from(input.buffer), fileName);
  } finally {
    client.close();
  }

  return {
    url: `${publicBaseUrl}/${year}/${month}/${fileName}`,
    driver: "ftp",
    remotePath,
  };
}

async function uploadToWhmHttp(
  input: UploadStorageInput,
  year: string,
  month: string,
  fileName: string
): Promise<UploadStorageResult> {
  const endpoint = process.env.STORAGE_HTTP_ENDPOINT?.trim();
  const secret = process.env.STORAGE_HTTP_SECRET?.trim();
  const publicBaseUrl = normalizePublicBaseUrl(process.env.STORAGE_PUBLIC_BASE_URL);

  if (!endpoint || !secret) {
    throw new Error(
      "Incomplete WHM HTTP storage config. Set STORAGE_HTTP_ENDPOINT and STORAGE_HTTP_SECRET."
    );
  }

  const fd = new FormData();
  const bytes = new Uint8Array(input.buffer);
  const blob = new Blob([bytes], {
    type: input.mimeType || "application/octet-stream",
  });
  fd.append("file", blob, fileName);
  fd.append("folder", `${year}/${month}`);
  fd.append("filename", fileName);

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "X-Upload-Secret": secret,
    },
    body: fd,
    signal: AbortSignal.timeout(25000),
  });

  const text = await res.text();
  let data: { ok?: boolean; url?: string; path?: string; error?: string } = {};
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      `WHM HTTP storage returned non-JSON (${res.status}): ${text.slice(0, 200)}`
    );
  }

  if (!res.ok || data.ok === false) {
    throw new Error(data.error || `WHM HTTP upload failed (${res.status})`);
  }

  let finalUrl = (data.url || "").trim();
  if (!finalUrl && data.path && publicBaseUrl) {
    finalUrl = `${publicBaseUrl}/${data.path.replace(/^\/+/, "")}`;
  }
  if (!finalUrl && publicBaseUrl) {
    finalUrl = `${publicBaseUrl}/${year}/${month}/${fileName}`;
  }
  if (!finalUrl) {
    throw new Error("WHM HTTP endpoint succeeded but returned no URL.");
  }

  return {
    url: finalUrl,
    driver: "whm-http",
    remotePath: data.path || `${year}/${month}/${fileName}`,
  };
}

export async function uploadToStorage(
  input: UploadStorageInput
): Promise<UploadStorageResult> {
  const driver = getStorageDriver();
  const { year, month } = buildDateSegment();
  const fileName = sanitizeFileName(input.originalName, input.ext);

  switch (driver) {
    case "sftp":
      return uploadToSftp(input, year, month, fileName);
    case "ftp":
      return uploadToFtp(input, year, month, fileName);
    case "whm-http":
      return uploadToWhmHttp(input, year, month, fileName);
    case "local":
    default:
      return uploadToLocal(input, year, month, fileName);
  }
}
