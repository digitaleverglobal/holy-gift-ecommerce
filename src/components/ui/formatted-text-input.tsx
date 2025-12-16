"use client";

import { useRef, useEffect, useState } from "react";
import { Button } from "./button";
import { Bold, Type, Palette } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";

interface FormattedTextInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function FormattedTextInput({
  value,
  onChange,
  placeholder = "Enter text",
  className = "",
}: FormattedTextInputProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [fontSize, setFontSize] = useState(16);
  const [selectedColor, setSelectedColor] = useState("#000000");
  const savedRange = useRef<Range | null>(null);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      const currentValue = value || "";
      editorRef.current.innerHTML = currentValue;
    }
  }, [value]);

  const saveSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      savedRange.current = selection.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    if (savedRange.current) {
      const selection = window.getSelection();
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(savedRange.current);
      }
    }
  };

  const handleInput = () => {
    if (editorRef.current) {
      saveSelection();
      onChange(editorRef.current.innerHTML);
    }
  };

  const applyFormat = (command: string, value?: string) => {
    editorRef.current?.focus();
    restoreSelection();
    document.execCommand(command, false, value);
    saveSelection();
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const handleBold = () => {
    applyFormat("bold");
  };

  const handleColorChange = (color: string) => {
    setSelectedColor(color);
    applyFormat("foreColor", color);
  };

  const increaseFontSize = () => {
    const newSize = Math.min(fontSize + 2, 48);
    setFontSize(newSize);
    applyFormat("fontSize", "7");
    if (editorRef.current) {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const span = document.createElement("span");
        span.style.fontSize = `${newSize}px`;
        // Keep line-height equal to font-size and make span inline-block
        // to avoid extra vertical gap at the top when font size changes.
        span.style.lineHeight = `${newSize}px`;
        span.style.display = "inline-block";
        span.style.verticalAlign = "middle";
        try {
          range.surroundContents(span);
        } catch (e) {
          span.appendChild(range.extractContents());
          range.insertNode(span);
        }
        saveSelection();
        onChange(editorRef.current.innerHTML);
      }
    }
  };

  const decreaseFontSize = () => {
    const newSize = Math.max(fontSize - 2, 10);
    setFontSize(newSize);
    applyFormat("fontSize", "1");
    if (editorRef.current) {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const span = document.createElement("span");
        span.style.fontSize = `${newSize}px`;
        // Keep line-height equal to font-size and make span inline-block
        // to avoid extra vertical gap at the top when font size changes.
        span.style.lineHeight = `${newSize}px`;
        span.style.display = "inline-block";
        span.style.verticalAlign = "middle";
        try {
          range.surroundContents(span);
        } catch (e) {
          span.appendChild(range.extractContents());
          range.insertNode(span);
        }
        saveSelection();
        onChange(editorRef.current.innerHTML);
      }
    }
  };

  const predefinedColors = [
    "#000000",
    "#FFFFFF",
    "#FF0000",
    "#00FF00",
    "#0000FF",
    "#FFFF00",
    "#FF00FF",
    "#00FFFF",
    "#FFA500",
    "#800080",
    "#008000",
    "#FFC0CB",
    "#A52A2A",
    "#808080",
    "#FFD700",
  ];

  return (
    <div className="space-y-2 w-full">
      <div className="flex items-center gap-2 p-2 border rounded-md bg-muted/50">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleBold}
          className="h-8 w-8 p-0"
          title="Bold"
        >
          <Bold className="h-4 w-4" />
        </Button>

        <Popover>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              title="Text Color"
            >
              <Palette className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={selectedColor}
                  onChange={(e) => handleColorChange(e.target.value)}
                  className="w-12 h-8 rounded border cursor-pointer"
                />
                <span className="text-sm font-medium">Custom Color</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {predefinedColors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => handleColorChange(color)}
                    className="w-8 h-8 rounded border-2 border-gray-300 hover:border-gray-500 transition-colors"
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            </div>
          </PopoverContent>
        </Popover>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={decreaseFontSize}
            className="h-8 w-8 p-0"
            title="Decrease Font Size"
          >
            <Type className="h-3 w-3" />
          </Button>
          <span className="text-xs text-muted-foreground min-w-[2rem] text-center">
            {fontSize}px
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={increaseFontSize}
            className="h-8 w-8 p-0"
            title="Increase Font Size"
          >
            <Type className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div
        ref={editorRef}
        contentEditable
        onInput={handleInput}
        onMouseUp={saveSelection}
        onKeyUp={saveSelection}
        onBlur={saveSelection}
        className={`formatted-text-editor min-h-[42px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${className}`}
        data-placeholder={placeholder}
        style={{
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          lineHeight: 1.25,
        }}
      />

      <style
        dangerouslySetInnerHTML={{
          __html: `
          .formatted-text-editor:empty:before {
            content: attr(data-placeholder);
            color: #999;
            font-style: italic;
          }
          .formatted-text-editor:focus:before {
            content: none;
          }
        `,
        }}
      />
    </div>
  );
}
