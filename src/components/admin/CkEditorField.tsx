"use client";

import { CKEditor } from "@ckeditor/ckeditor5-react";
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

class LocalUploadAdapter {
  private loader: FileLoader;

  constructor(loader: FileLoader) {
    this.loader = loader;
  }

  async upload(): Promise<{ default: string }> {
    const file = await this.loader.file;
    if (!file) throw new Error("No file selected");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload/", {
      method: "POST",
      body: fd,
    });
    const raw = await res.text();
    let data: { url?: string; error?: string } = {};
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error(`Upload failed (HTTP ${res.status})`);
    }
    if (!res.ok || !data.url) {
      throw new Error(data.error || "Upload failed");
    }
    return { default: data.url };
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

export default function CkEditorField({
  value,
  onChange,
  placeholder = "Write your content here...",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="crown-ckeditor rounded-xl overflow-hidden border border-gray-200 bg-white">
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
    </div>
  );
}
