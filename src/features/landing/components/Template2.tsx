import React from "react";
import { Clock } from "lucide-react";

const Template2 = () => {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 p-6">
      <div className="text-center max-w-md">
        {/* Icon */}
        <div className="flex items-center justify-center w-24 h-24 mx-auto rounded-full bg-blue-100 shadow-inner animate-pulse">
          <Clock className="w-12 h-12 text-blue-600" />
        </div>

        {/* Title */}
        <h1 className="mt-6 text-4xl font-extrabold text-gray-900 tracking-tight">
          🚧 Template 2
        </h1>

        {/* Subtext */}
        <p className="mt-3 text-lg text-gray-600">
          This theme is{" "}
          <span className="font-semibold text-blue-600">not available</span>{" "}
          yet.
        </p>
        <p className="text-gray-500 mt-1">
          We’re working hard to bring it to you.
        </p>

        {/* Coming Soon Badge */}
        <div className="mt-6 inline-block px-6 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-full shadow-md animate-bounce">
          🚀 Coming Soon
        </div>

        {/* Stay tuned text */}
        <p className="mt-6 text-gray-500 italic">
          Stay tuned for the update ✨
        </p>
      </div>
    </div>
  );
};

export default Template2;
