"use client";

const COMPRESSIBLE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/bmp",
]);

const MAX_DIMENSION = 1600;
const TARGET_MAX_BYTES = 850 * 1024; // stay safely under Nginx default 1MB limit

function renameExtension(name: string, newExt: string): string {
  const idx = name.lastIndexOf(".");
  const base = idx > 0 ? name.slice(0, idx) : name || "image";
  return `${base}${newExt}`;
}

async function optimizeImageForUpload(file: File): Promise<File> {
  const mime = (file.type || "").toLowerCase();
  if (!COMPRESSIBLE_TYPES.has(mime)) {
    return file;
  }
  if (file.size <= TARGET_MAX_BYTES && (mime === "image/jpeg" || mime === "image/webp" || mime === "image/png")) {
    return file;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Could not decode image"));
        el.src = objectUrl;
      });

      const scale = Math.min(1, MAX_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const width = Math.max(1, Math.round((img.naturalWidth || MAX_DIMENSION) * scale));
      const height = Math.max(1, Math.round((img.naturalHeight || MAX_DIMENSION) * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, width, height);

      const outputType = mime === "image/png" || mime === "image/webp" ? "image/webp" : "image/jpeg";
      const outputExt = outputType === "image/webp" ? ".webp" : ".jpg";

      for (const quality of [0.86, 0.74, 0.62]) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, outputType, quality)
        );
        if (blob && (blob.size <= TARGET_MAX_BYTES || quality === 0.62)) {
          if (blob.size < file.size || mime === "image/bmp" || mime === "image/avif") {
            return new File([blob], renameExtension(file.name, outputExt), {
              type: outputType,
            });
          }
          break;
        }
      }
      return file;
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return file;
  }
}

export async function uploadAdminImage(rawFile: File): Promise<{ url: string; driver?: string }> {
  const file = await optimizeImageForUpload(rawFile);
  const fd = new FormData();
  fd.append("file", file);

  const res = await fetch("/api/admin/upload/", {
    method: "POST",
    body: fd,
  });

  const rawText = await res.text();
  let data: { ok?: boolean; url?: string; driver?: string; error?: string } = {};
  try {
    data = JSON.parse(rawText);
  } catch {
    const msg =
      res.status === 413
        ? "Image is too large for the server limit (HTTP 413). Try a smaller file."
        : `Upload failed (HTTP ${res.status}): ${rawText.slice(0, 120) || "Invalid server response"}`;
    throw new Error(msg);
  }

  if (!res.ok || !data.url) {
    throw new Error(data.error || `Image upload failed (HTTP ${res.status}).`);
  }

  return { url: data.url, driver: data.driver };
}
