"use client";

import { useState } from "react";
import { Upload, X } from "lucide-react";

export function ImageUploadField({
  label,
  value,
  onChange,
  placeholder = "/media/uploads/...",
  onNotify,
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  placeholder?: string;
  onNotify?: (type: "ok" | "err", text: string) => void;
}) {
  const [uploading, setUploading] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload/", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        onNotify?.("err", data.error || "Image upload failed.");
      } else {
        onChange(data.url);
        onNotify?.("ok", `Uploaded ${data.url}`);
      }
    } catch {
      onNotify?.("err", "Network error during image upload.");
    } finally {
      setUploading(false);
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
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-w-0 rounded-xl bg-white border border-gray-200 px-3.5 py-2 text-sm focus:outline-none focus:border-[#f99a08]"
        />
        <label className="inline-flex items-center justify-center gap-1.5 bg-[#0d0d0d] hover:bg-black text-[#f99a08] text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer shrink-0">
          <Upload className="w-3.5 h-3.5" />
          {uploading ? "Uploading..." : "Upload Image"}
          <input
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
        </label>
      </div>

      {value && (
        <div className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-gray-200">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={value}
              alt={label}
              className="w-14 h-10 rounded-lg object-cover bg-gray-100 shrink-0"
            />
            <span className="text-[11px] text-gray-500 font-mono truncate">
              {value}
            </span>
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
