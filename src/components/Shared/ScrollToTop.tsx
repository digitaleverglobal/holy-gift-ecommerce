import React, { useState, useEffect } from "react";
import { ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ScrollToTop() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Show scroll to top button
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!showScrollTop) return null;

  return (
    <Button
      onClick={scrollToTop}
      className="fixed bottom-20 md:bottom-6 right-6 z-50 rounded-full w-12 h-12 bg-emerald-600 hover:bg-emerald-700 shadow-lg transform hover:scale-110 transition-all duration-200"
      size="sm"
    >
      <ChevronUp className="h-5 w-5" />
    </Button>
  );
}
