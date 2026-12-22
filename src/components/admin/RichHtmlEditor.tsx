"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import dynamic from "next/dynamic";

const CkEditorField = dynamic(() => import("./CkEditorField"), {
  ssr: false,
  loading: () => (
    <div className="border border-gray-200 rounded-xl p-4 min-h-[260px] bg-gray-50 text-xs text-gray-500 flex items-center justify-center">
      Loading CKEditor...
    </div>
  ),
});

class EditorErrorBoundary extends Component<
  {
    fallback: (errorMsg: string) => ReactNode;
    children: ReactNode;
  },
  { hasError: boolean; errorMsg: string }
> {
  constructor(props: {
    fallback: (errorMsg: string) => ReactNode;
    children: ReactNode;
  }) {
    super(props);
    this.state = { hasError: false, errorMsg: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      errorMsg: error?.message || "Rich text editor failed to initialize.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[RichHtmlEditor Error]", error, info);
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback(this.state.errorMsg);
    }
    return this.props.children;
  }
}

export function RichHtmlEditor({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  return (
    <EditorErrorBoundary
      fallback={(errorMsg) => (
        <div className="space-y-2">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Visual CKEditor could not load ({errorMsg}). Showing raw HTML editor
            fallback so your content remains editable.
          </div>
          <textarea
            rows={14}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder || "<h2>Heading</h2><p>Write article HTML...</p>"}
            className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#f99a08]"
          />
        </div>
      )}
    >
      <CkEditorField
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
    </EditorErrorBoundary>
  );
}
