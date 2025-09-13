"use client";

import { useRef } from "react";
import dynamic from "next/dynamic";

// Dynamically import JoditEditor to avoid SSR issues
const JoditEditor = dynamic(() => import("jodit-react"), {
  ssr: false,
  loading: () => (
    <div className="min-h-[200px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
      <div className="flex items-center justify-center h-48 text-muted-foreground">
        Loading editor...
      </div>
    </div>
  ),
});

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder,
}: RichTextEditorProps) {
  const editor = useRef(null);

  const config = {
    readonly: false,
    placeholder: placeholder || "Start typing...",
    height: 300,
    toolbar: true,
    spellcheck: true,
    language: "en",
    toolbarButtonSize: "middle" as const,
    theme: "default",
    allowPopupOutOfEditor: false, // 👈 keep dropdowns inside editor box

    buttons: [
      "bold",
      "italic",
      "underline",
      "|",
      "ul",
      "ol",
      "|",
      "font",
      "fontsize",
      "|",
      "paragraph",
      "|",
      "image",
      "link",
      "|",
      "align",
      "|",
      "undo",
      "redo",
      "|",
      "hr",
      "eraser",
      "fullsize",
    ],
    removeButtons: ["brush", "file"],
    showXPathInStatusbar: false,
    showCharsCounter: true,
    showWordsCounter: true,
    allowTabNavigation: false,
  };

  return (
    <div className="jodit-container">
      <JoditEditor
        ref={editor}
        value={value}
        config={config}
        onBlur={(newContent) => onChange(newContent)}
        onChange={() => {}}
        {...({
          onInit: (instance: any) => {
            instance.e.on("afterOpenPopup", (popup: HTMLElement) => {
              const editorContainer = instance.container;
              if (
                editorContainer &&
                popup &&
                popup.parentNode === document.body
              ) {
                editorContainer.appendChild(popup);
              }
            });
          },
        } as any)}
      />
    </div>
  );
}
