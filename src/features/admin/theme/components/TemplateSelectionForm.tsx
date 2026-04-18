"use client";
import React, { useState } from "react";
import { updateTemplateSelection } from "../lib/api/templateApiClient";
import { ITemplateSelection } from "../types/templateSelection.type";
import { Button } from "@/components/ui/button";

const TemplateSelectionForm: React.FC<{
  templateSelection: ITemplateSelection;
}> = ({ templateSelection }) => {
  const [templateNumber, setTemplateNumber] = useState<1 | 2>(
    Number(templateSelection.template_number) === 2 ? 2 : 1
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleUpdate = async () => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const { success, data } = await updateTemplateSelection({
        template_number: templateNumber,
      });
      if (success) {
        setSuccess(`Template ${data.template_number} selected successfully`);
      } else {
        setError("Failed to update template selection");
      }
    } catch (err) {
      setError("An error occurred while updating the template");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto  p-8 bg-gradient-to-br from-white via-gray-50 to-gray-100 rounded border border-gray-200">
      <h2 className="text-xl font-semibold mb-6 text-gray-900 tracking-tight">
        🎨 Select Landing Page Template
      </h2>

      {/* Template Options */}
      <div className="grid grid-cols-2 gap-6 mb-8">
        {/* Template 1 Card */}
        <div
          onClick={() => setTemplateNumber(1)}
          className={`cursor-pointer rounded-xl border-2 transition-all duration-200 overflow-hidden shadow-sm hover:shadow-md relative ${
            templateNumber === 1
              ? "border-red-200 ring-1 ring-red-200"
              : "border-gray-200"
          }`}
        >
          {templateNumber === 1 && (
            <div className="absolute top-3 right-3 z-10">
              <span className="bg-gray-500 text-white text-xs font-semibold px-2 py-1 rounded-md shadow-md">
                ✅ Selected
              </span>
            </div>
          )}
          <div className="bg-[url('/bg1.jpg')] bg-cover bg-center">
            <div className="h-32  bg-white/75 flex items-center justify-center text-[#333333] font-bold text-lg">
              Template 1
            </div>
          </div>
          <div className="p-3 text-center font-medium bg-white border-t border-gray-200 text-gray-700">
            Clean & Modern
          </div>
        </div>

        {/* Template 2 Card */}
        <div
          onClick={() => setTemplateNumber(2)}
          className={`cursor-pointer rounded-xl border-2 transition-all duration-200 overflow-hidden shadow-sm hover:shadow-md relative ${
            templateNumber === 2
              ? "border-red-200 ring-1 ring-red-200"
              : "border-gray-200"
          }`}
        >
          {templateNumber === 2 && (
            <div className="absolute top-3 right-3 z-10">
              <span className="bg-gray-500 text-white text-xs font-semibold px-2 py-1 rounded-md shadow-md">
                ✅ Selected
              </span>
            </div>
          )}
          <div className=" bg-[url('/bg2.jpg')] bg-repeat bg-contain">
            <div className="h-32 bg-white/75 flex items-center justify-center text-[#333333] font-bold text-lg">
              Template 2
            </div>
          </div>
          <div className="p-3 text-center font-medium bg-white border-t border-gray-200 text-gray-700">
            Bold & Stylish
          </div>
        </div>
      </div>

      {/* Update Button */}
      <div>
        <Button
          onClick={handleUpdate}
          disabled={loading}
          className="w-40 py-3 px-5   rounded shadow-md focus:outline-none focus:ring-4 focus:ring-emerald-300 disabled:bg-emerald-400 disabled:cursor-not-allowed transition-all"
        >
          {loading ? "Updating..." : "Update Template"}
        </Button>
      </div>

      {/* Feedback Messages */}
      {success && (
        <p className="mt-5 text-green-600 font-medium bg-green-50 border border-green-200 p-3 rounded">
          ✅ {success}
        </p>
      )}
      {error && (
        <p className="mt-5 text-red-600 font-medium bg-red-50 border border-red-200 p-3 rounded">
          ⚠️ {error}
        </p>
      )}
    </div>
  );
};

export default TemplateSelectionForm;
