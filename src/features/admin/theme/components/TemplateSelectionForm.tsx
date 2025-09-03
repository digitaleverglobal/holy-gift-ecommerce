"use client";
import React, { useState } from "react";
import { updateTemplateSelection } from "../lib/api/templateApiClient";
import { ITemplateSelection } from "../types/templateSelection.type";

const TemplateSelectionForm: React.FC<{
  templateSelection: ITemplateSelection;
}> = ({ templateSelection }) => {
  const [templateNumber, setTemplateNumber] = useState<1 | 2>(
    Number(templateSelection.template_number) === 2 ? 2 : 1
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Handle template selection update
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
    <div className="max-w-md mx-auto p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">
        Select Landing Page Template
      </h2>
      <div className="mb-4">
        <label className="block text-gray-700 font-medium mb-2">
          Template Number Eroor handling failed (no such file or directory)
          Template Number
        </label>
        <select
          value={templateNumber}
          onChange={(e) => setTemplateNumber(parseInt(e.target.value) as 1 | 2)}
          className="block w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="1">Template 1</option>
          <option value="2">Template 2</option>
        </select>
      </div>
      <div className="mt-4">
        <button
          onClick={handleUpdate}
          disabled={loading}
          className={`w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-blue-400 disabled:cursor-not-allowed`}
        >
          {loading ? "Updating..." : "Update Template"}
        </button>
      </div>
      {success && <p className="mt-4 text-green-600">{success}</p>}
      {error && <p className="mt-4 text-red-600">{error}</p>}
    </div>
  );
};

export default TemplateSelectionForm;
