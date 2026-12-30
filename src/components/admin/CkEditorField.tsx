"use client";

import { useRef, useState } from "react";
import { CKEditor } from "@ckeditor/ckeditor5-react";
import { Maximize2, Minimize2, MoveVertical } from "lucide-react";
import {
  Alignment,
  BlockQuote,
  Bold,
  ClassicEditor,
  Essentials,
  GeneralHtmlSupport,
  Heading,
  Image,
  ImageInsert,
  ImageUpload,
  Italic,
  Link,
  List,
  Paragraph,
  SourceEditing,
  Strikethrough,
  Table,
  TableToolbar,
  Underline,
  Undo,
  type Editor,
  type FileLoader,
} from "ckeditor5";
import "ckeditor5/ckeditor5.css";
import { uploadAdminImage } from "@/lib/client-upload";

class LocalUploadAdapter {
  private loader: FileLoader;

  constructor(loader: FileLoader) {
    this.loader = loader;
  }

  async upload(): Promise<{ default: string }> {
    const file = await this.loader.file;
    if (!file) throw new Error("No file selected");
    const result = await uploadAdminImage(file);
    return { default: result.url };
  }

  abort(): void {
    // no-op
  }
}

function LocalUploadAdapterPlugin(editor: Editor) {
  const fileRepo = editor.plugins.get("FileRepository") as {
    createUploadAdapter?: (loader: FileLoader) => LocalUploadAdapter;
  };
  fileRepo.createUploadAdapter = (loader: FileLoader) =>
    new LocalUploadAdapter(loader);
}

const HEIGHT_PRESETS = [
  { label: "Compact", value: 320 },
  { label: "Default", value: 480 },
  { label: "Tall", value: 700 },
  { label: "XL", value: 920 },
];

export default function CkEditorField({
  value,
  onChange,
  placeholder = "Write your content here...",
  defaultHeight = 480,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  defaultHeight?: number;
}) {
  const [editorHeight, setEditorHeight] = useState(defaultHeight);
  const dragStartRef = useRef<{ y: number; height: number } | null>(null);

  const startResizeDrag = (clientY: number) => {
    dragStartRef.current = { y: clientY, height: editorHeight };
    const onMove = (ev: MouseEvent) => {
      if (!dragStartRef.current) return;
      const delta = ev.clientY - dragStartRef.current.y;
      setEditorHeight(Math.max(240, Math.min(1200, dragStartRef.current.height + delta)));
    };
    const onTouchMove = (ev: TouchEvent) => {
      if (!dragStartRef.current || !ev.touches[0]) return;
      const delta = ev.touches[0].clientY - dragStartRef.current.y;
      setEditorHeight(Math.max(240, Math.min(1200, dragStartRef.current.height + delta)));
    };
    const stop = () => {
      dragStartRef.current = null;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", stop);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", stop);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", stop);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", stop);
  };

  return (
    <div
      className="crown-ckeditor rounded-xl overflow-hidden border border-gray-200 bg-white"
      style={{ "--ck-editor-height": `${editorHeight}px` } as React.CSSProperties}
    >
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-gray-50 border-b border-gray-200 text-xs">
        <span className="text-gray-500 font-medium">
          Editor height: <strong className="text-[#141b38]">{editorHeight}px</strong>
        </span>
        <div className="flex items-center gap-1 flex-wrap">
          {HEIGHT_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setEditorHeight(preset.value)}
              className={`px-2 py-0.5 rounded-md font-semibold transition-colors cursor-pointer ${
                editorHeight === preset.value
                  ? "bg-[#141b38] text-[#f99a08]"
                  : "bg-white text-gray-600 border border-gray-200 hover:border-[#f99a08]"
              }`}
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            title="Decrease height"
            onClick={() => setEditorHeight((h) => Math.max(240, h - 100))}
            className="p-1 rounded-md bg-white border border-gray-200 text-gray-600 hover:border-[#f99a08] cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Increase height"
            onClick={() => setEditorHeight((h) => Math.min(1200, h + 100))}
            className="p-1 rounded-md bg-white border border-gray-200 text-gray-600 hover:border-[#f99a08] cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <CKEditor
        editor={ClassicEditor}
        data={value}
        config={{
          licenseKey: "GPL",
          placeholder,
          extraPlugins: [LocalUploadAdapterPlugin],
          plugins: [
            Essentials,
            Paragraph,
            Heading,
            Bold,
            Italic,
            Underline,
            Strikethrough,
            Link,
            List,
            BlockQuote,
            Image,
            ImageInsert,
            ImageUpload,
            Table,
            TableToolbar,
            Alignment,
            SourceEditing,
            GeneralHtmlSupport,
            Undo,
          ],
          toolbar: [
            "undo",
            "redo",
            "|",
            "heading",
            "|",
            "bold",
            "italic",
            "underline",
            "strikethrough",
            "link",
            "|",
            "bulletedList",
            "numberedList",
            "blockQuote",
            "|",
            "insertTable",
            "insertImage",
            "alignment",
            "|",
            "sourceEditing",
          ],
          htmlSupport: {
            allow: [
              {
                name: /.*/,
                attributes: true,
                classes: true,
                styles: true,
              },
            ],
          },
          table: {
            contentToolbar: ["tableColumn", "tableRow", "mergeTableCells"],
          },
        }}
        onChange={(_, editor) => {
          const data = editor.getData();
          onChange(data);
        }}
      />

      <div
        role="separator"
        aria-label="Drag to resize editor height"
        onMouseDown={(e) => {
          e.preventDefault();
          startResizeDrag(e.clientY);
        }}
        onTouchStart={(e) => {
          if (e.touches[0]) startResizeDrag(e.touches[0].clientY);
        }}
        className="h-5 bg-gray-50 hover:bg-amber-50 border-t border-gray-200 flex items-center justify-center gap-1.5 text-[11px] text-gray-500 cursor-ns-resize select-none"
      >
        <MoveVertical className="w-3 h-3 text-[#a15000]" />
        <span>Drag to resize</span>
      </div>
    </div>
  );
}
