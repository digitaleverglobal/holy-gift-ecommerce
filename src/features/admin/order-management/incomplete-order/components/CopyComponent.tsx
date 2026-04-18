import { Copy, Check } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
import { handleCopy } from "../../orders/utils/lib";
import { cn } from "@/lib/utils";

interface CopyComponentProps {
  copyText: string;
  size?: number;
  color?: string;
  copiedColor?: string;
  resetDelay?: number;
  className?: string;
  onCopy?: (text: string) => void;
}

const CopyComponent = ({
  copyText,
  size = 18,
  color = "#000",
  copiedColor = "#10b981",
  resetDelay = 2000,
  className,
  onCopy,
}: CopyComponentProps) => {
  const [isCopied, setIsCopied] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleClick = async () => {
    if (isCopied || !copyText) return;

    await handleCopy(copyText);
    setIsCopied(true);
    onCopy?.(copyText);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      setIsCopied(false);
    }, resetDelay);
  };

  return (
    <div
      onClick={handleClick}
      className={cn(
        "inline-flex items-center cursor-pointer transition-opacity",
        isCopied ? "opacity-100" : "hover:opacity-80",
        className
      )}
    >
      {isCopied ? (
        <Check size={size} color={copiedColor} />
      ) : (
        <Copy size={size} color={color} />
      )}
    </div>
  );
};

export default CopyComponent;
