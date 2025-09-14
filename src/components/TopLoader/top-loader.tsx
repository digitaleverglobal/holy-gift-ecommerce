"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import NProgress from "nprogress";
import "nprogress/nprogress.css";

interface NavigationProgressProps {
  showSpinner?: boolean;
  color?: string;
  height?: number;
  delay?: number;
}
// Configure NProgress
NProgress.configure({
  minimum: 0.3,
  easing: "ease",
  speed: 500,
  showSpinner: false,
});

export default function TopLoader({
  showSpinner = false,
  color = "#0070f3",
  height = 3,
  delay = 100,
}: NavigationProgressProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // const [isNavigating, setIsNavigating] = useState(false);

  // useEffect(() => {
  //   // Configure NProgress
  //   NProgress.configure({
  //     showSpinner,
  //     trickleSpeed: 200,
  //     minimum: 0.08,
  //     easing: "ease",
  //     speed: 200,
  //   });

  //   // Add custom styles
  //   const styleId = "nprogress-custom-styles";
  //   let existingStyle = document.getElementById(styleId);

  //   if (!existingStyle) {
  //     const style = document.createElement("style");
  //     style.id = styleId;
  //     document.head.appendChild(style);
  //     existingStyle = style;
  //   }

  //   existingStyle.innerHTML = `
  //     #nprogress {
  //       pointer-events: none;
  //     }
  //     #nprogress .bar {
  //       background: ${color} !important;
  //       position: fixed;
  //       z-index: 1031;
  //       top: 0;
  //       left: 0;
  //       width: 100%;
  //       height: ${height}px !important;
  //     }
  //     #nprogress .peg {
  //       display: block;
  //       position: absolute;
  //       right: 0px;
  //       width: 100px;
  //       height: 100%;
  //       box-shadow: 0 0 10px ${color}, 0 0 5px ${color} !important;
  //       opacity: 1.0;
  //       transform: rotate(3deg) translate(0px, -4px);
  //     }
  //     #nprogress .spinner {
  //       display: ${showSpinner ? "block" : "none"};
  //       position: fixed;
  //       z-index: 1031;
  //       top: 15px;
  //       right: 15px;
  //     }
  //     #nprogress .spinner-icon {
  //       width: 18px;
  //       height: 18px;
  //       box-sizing: border-box;
  //       border: solid 2px transparent;
  //       border-top-color: ${color} !important;
  //       border-left-color: ${color} !important;
  //       border-radius: 50%;
  //       animation: nprogress-spinner 400ms linear infinite;
  //     }
  //     @keyframes nprogress-spinner {
  //       0%   { transform: rotate(0deg); }
  //       100% { transform: rotate(360deg); }
  //     }
  //   `;

  //   return () => {
  //     const style = document.getElementById(styleId);
  //     if (style) {
  //       document.head.removeChild(style);
  //     }
  //   };
  // }, [showSpinner, color, height]);

  useEffect(() => {
    // setIsNavigating(true);
    NProgress.start();

    const timer = setTimeout(() => {
      // setIsNavigating(false);
      NProgress.done();
    }, delay);

    return () => {
      clearTimeout(timer);
      // if (isNavigating) {
      NProgress.done();
      // }
    };
  }, [pathname, searchParams]);

  return null;
}
