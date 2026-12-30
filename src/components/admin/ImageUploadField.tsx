"use client";

import { useEffect, useState } from "react";
import { Upload, X, AlertCircle } from "lucide-react";
import { uploadAdminImage } from "@/lib/client-upload";

export function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = "/media/uploads/...",
  onNotify,
  onUploadingChange,
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
  onNotify?: (type: "ok" | "err", text: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [imgBroken, setImgBroken] = useState(false);

  useEffect(() => {
    setImgBroken(false);
  }, [value]);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError("");
    onUploadingChange?.(true);
    try {
      const result = await uploadAdminImage(file);
      setImgBroken(false);
      onChange(result.url);
      onNotify?.("ok", `Uploaded ${result.url}`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Network error during image upload.";
      setUploadError(msg);
      onNotify?.("err", msg);
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-gray-600">{label}</label>
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            setUploadError("");
            onChange(e.target.value);
          }}
          className="flex-1 min-w-0 rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#f99a08]"
        />
        <label className="inline-flex items-center justify-center gap-1.5 bg-[#0d0d0d] hover:bg-black text-[#f99a08] text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" />
          {uploading ? "Uploading..." : "Upload Local"}
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={handleFile}
            className="hidden"
          />
        </label>
      </div>

      {uploadError && (
        <div className="flex items-start gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{uploadError}</span>
        </div>
      )}

      {value && (
        <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-gray-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={value}
              alt={label}
              onLoad={() => setImgBroken(false)}
              onError={() => setImgBroken(true)}
              className="w-16 h-12 rounded-lg object-cover bg-gray-100 shrink-0"
            />
            <div className="min-w-0">
              <span className="block text-[11px] text-gray-500 font-mono truncate">
                {value}
              </span>
              {imgBroken && (
                <span className="inline-flex items-center gap-1 text-[11px] text-red-600 font-medium mt-0.5">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  Preview failed to load — verify URL/storage
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            title="Clear image"
            onClick={() => onChange("")}
            className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
