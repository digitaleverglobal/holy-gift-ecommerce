import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Strikethrough,
  Palette,
  Image as ImageIcon,
} from "lucide-react";
import { Toggle } from "../ui/toggle";
import { Editor } from "@tiptap/react";
import React from "react";

export default function MenuBar({ editor }: { editor: Editor | null }) {
  if (!editor) return null;

  /* ================= FORCE RERENDER ================= */
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const update = () => setTick((t) => t + 1);
    editor.on("transaction", update);
    editor.on("selectionUpdate", update);
    return () => {
      editor.off("transaction", update);
      editor.off("selectionUpdate", update);
    };
  }, [editor]);

  /* ================= FONT SIZE ================= */
  const fontSizes = [
    "12px",
    "14px",
    "16px",
    "18px",
    "20px",
    "24px",
    "32px",
    "40px",
    "48px",
  ];

  const currentFontSize = editor.getAttributes("textStyle")?.fontSize || "";

  const applyFontSize = (size: string) => {
    if (!size) {
      editor.chain().focus().unsetMark("textStyle").run();
      return;
    }
    editor.chain().focus().setMark("textStyle", { fontSize: size }).run();
  };

  /* ================= TEXT COLOR ================= */
  const currentColor = editor.getAttributes("textStyle")?.color || "#000000";

  const applyColor = (color: string) => {
    editor.chain().focus().setColor(color).run();
  };

  /* ================= IMAGE UPLOAD ================= */
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const addImageFromDevice = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      editor
        .chain()
        .focus()
        .setImage({ src: reader.result as string })
        .run();
    };
    reader.readAsDataURL(file);
  };

  /* ================= TOOLBAR OPTIONS ================= */
  const Options = [
    {
      icon: <Heading1 className="size-4" />,
      onClick: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
      pressed: editor.isActive("heading", { level: 1 }),
    },
    {
      icon: <Heading2 className="size-4" />,
      onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
      pressed: editor.isActive("heading", { level: 2 }),
    },
    {
      icon: <Heading3 className="size-4" />,
      onClick: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
      pressed: editor.isActive("heading", { level: 3 }),
    },
    {
      icon: <Bold className="size-4" />,
      onClick: () => editor.chain().focus().toggleBold().run(),
      pressed: editor.isActive("bold"),
    },
    {
      icon: <Italic className="size-4" />,
      onClick: () => editor.chain().focus().toggleItalic().run(),
      pressed: editor.isActive("italic"),
    },
    {
      icon: <Strikethrough className="size-4" />,
      onClick: () => editor.chain().focus().toggleStrike().run(),
      pressed: editor.isActive("strike"),
    },
    {
      icon: <AlignLeft className="size-4" />,
      onClick: () => editor.chain().focus().setTextAlign("left").run(),
      pressed: editor.isActive({ textAlign: "left" }),
    },
    {
      icon: <AlignCenter className="size-4" />,
      onClick: () => editor.chain().focus().setTextAlign("center").run(),
      pressed: editor.isActive({ textAlign: "center" }),
    },
    {
      icon: <AlignRight className="size-4" />,
      onClick: () => editor.chain().focus().setTextAlign("right").run(),
      pressed: editor.isActive({ textAlign: "right" }),
    },
    {
      icon: <List className="size-4" />,
      onClick: () => editor.chain().focus().toggleBulletList().run(),
      pressed: editor.isActive("bulletList"),
    },
    {
      icon: <ListOrdered className="size-4" />,
      onClick: () => editor.chain().focus().toggleOrderedList().run(),
      pressed: editor.isActive("orderedList"),
    },
    {
      icon: <Highlighter className="size-4" />,
      onClick: () => editor.chain().focus().toggleHighlight().run(),
      pressed: editor.isActive("highlight"),
    },
  ];

  return (
    <div className="border rounded-md p-2 mb-2 bg-slate-50 flex flex-wrap gap-2">
      {/* Font Size */}
      <select
        value={currentFontSize}
        onChange={(e) => applyFontSize(e.target.value)}
        className="border rounded px-2 py-1 text-sm bg-white"
      >
        <option value="">Font size</option>
        {fontSizes.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>

      {/* Text Color */}
      <div className="flex items-center gap-1">
        <Palette className="size-4 text-gray-600" />
        <input
          type="color"
          value={currentColor}
          onChange={(e) => applyColor(e.target.value)}
          className="h-8 w-8 cursor-pointer border rounded"
          title="Text color"
        />
      </div>

      {/* Add Image */}
      <Toggle
        pressed={false}
        onPressedChange={() => fileInputRef.current?.click()}
      >
        <ImageIcon className="size-4" />
      </Toggle>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) addImageFromDevice(file);
          e.target.value = "";
        }}
      />

      {/* Toolbar Buttons */}
      {Options.map((option, index) => (
        <Toggle
          key={index}
          pressed={option.pressed}
          onPressedChange={option.onClick}
        >
          {option.icon}
        </Toggle>
      ))}
    </div>
  );
}
