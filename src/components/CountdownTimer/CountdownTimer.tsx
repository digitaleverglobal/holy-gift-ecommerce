"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface CountdownTimerProps {
  duration: string; // Format: "2d 3h" or "12h" or "5d" or "30m"
  onExpired?: () => void;
  className?: string;
}

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

// Parse duration string to milliseconds
function parseDuration(duration: string): number {
  const trimmed = duration.trim();
  let totalMs = 0;

  // Parse days
  const daysMatch = trimmed.match(/(\d+)d/);
  if (daysMatch) {
    totalMs += parseInt(daysMatch[1]) * 24 * 60 * 60 * 1000;
  }

  // Parse hours
  const hoursMatch = trimmed.match(/(\d+)h/);
  if (hoursMatch) {
    totalMs += parseInt(hoursMatch[1]) * 60 * 60 * 1000;
  }

  // Parse minutes
  const minutesMatch = trimmed.match(/(\d+)m/);
  if (minutesMatch) {
    totalMs += parseInt(minutesMatch[1]) * 60 * 1000;
  }

  return totalMs;
}

// Calculate time left from milliseconds
function calculateTimeLeft(ms: number): TimeLeft {
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));
  const hours = Math.floor((ms % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((ms % (1000 * 60)) / 1000);

  return { days, hours, minutes, seconds };
}

export function CountdownTimer({
  duration,
  onExpired,
  className = "",
}: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!duration || !isClient) return;

    const durationMs = parseDuration(duration);
    if (durationMs === 0) return;

    // Initialize with the duration
    const endTime = Date.now() + durationMs;
    const storageKey = `countdown_${duration.replace(/\s/g, "_")}`;

    // Try to get stored end time
    const storedEndTime = localStorage.getItem(storageKey);
    let targetEndTime = endTime;

    if (storedEndTime) {
      const parsedEndTime = parseInt(storedEndTime);
      if (parsedEndTime > Date.now()) {
        targetEndTime = parsedEndTime;
      } else {
        // Timer expired, restart
        targetEndTime = Date.now() + durationMs;
        localStorage.setItem(storageKey, targetEndTime.toString());
      }
    } else {
      localStorage.setItem(storageKey, targetEndTime.toString());
    }

    const updateTimer = () => {
      const now = Date.now();
      const remaining = targetEndTime - now;

      if (remaining <= 0) {
        // Timer expired, restart
        const newEndTime = Date.now() + durationMs;
        localStorage.setItem(storageKey, newEndTime.toString());
        targetEndTime = newEndTime;
        if (onExpired) onExpired();
        setTimeLeft(calculateTimeLeft(durationMs));
      } else {
        setTimeLeft(calculateTimeLeft(remaining));
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [duration, onExpired, isClient]);

  if (!isClient) {
    return null; // or a loading skeleton
  }

  const hasDays = timeLeft.days > 0;

  return (
    <div
      className={`bg-gradient-to-br border from-red-50 to-orange-50 text-amber-500 py-4 sm:py-6 px-4 sm:px-6 rounded-lg  ${className}`}
    >
      <div className="flex items-center justify-center gap-2 mb-3 sm:mb-4">
        <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
        <h3 className="text-base sm:text-lg font-semibold">
          অফার শেষ হতে বাকি
        </h3>
        <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
      </div>
      <div
        className={`grid gap-2 sm:gap-3 text-center ${
          hasDays ? "grid-cols-4" : "grid-cols-3"
        }`}
      >
        {hasDays && (
          <div className="bg-gradient-to-br from-red-100 to-orange-100 border backdrop-blur-sm rounded-lg p-2 sm:p-3">
            <div className="text-2xl sm:text-3xl font-bold">
              {timeLeft.days}
            </div>
            <div className="text-xs uppercase mt-1">দিন</div>
          </div>
        )}
        <div className="bg-gradient-to-br from-red-100 to-orange-100 border backdrop-blur-sm rounded-lg p-2 sm:p-3">
          <div className="text-2xl sm:text-3xl font-bold">
            {timeLeft.hours.toString().padStart(2, "0")}
          </div>
          <div className="text-xs uppercase mt-1">ঘন্টা</div>
        </div>
        <div className="bg-gradient-to-br from-red-100 to-orange-100 border backdrop-blur-sm rounded-lg p-2 sm:p-3">
          <div className="text-2xl sm:text-3xl font-bold">
            {timeLeft.minutes.toString().padStart(2, "0")}
          </div>
          <div className="text-xs uppercase mt-1">মিনিট</div>
        </div>
        <div className="bg-gradient-to-br from-red-100 to-orange-100 border backdrop-blur-sm rounded-lg p-2 sm:p-3">
          <div className="text-2xl sm:text-3xl font-bold text-red-500">
            {timeLeft.seconds.toString().padStart(2, "0")}
          </div>
          <div className="text-xs uppercase mt-1">সেকেন্ড</div>
        </div>
      </div>
    </div>
  );
}
