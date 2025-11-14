"use client";

import { useState, useEffect } from "react";
import { getHomeCampaigns, type HomeCampaign } from "@/lib/api/home-campaigns";
import CampaignContent2 from "./CampaignContent2";

function CampaignSkeleton() {
  return (
    <div className="space-y-8">
      {/* Header skeleton */}
      <div className="text-center space-y-2">
        <div className="h-8 bg-gray-300 rounded w-64 mx-auto animate-pulse" />
        <div className="h-4 bg-gray-300 rounded w-96 mx-auto animate-pulse" />
      </div>

      {/* Campaign card skeleton */}
      <div className="bg-white rounded-2xl p-6 border border-gray-300 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <div className="h-6 bg-gray-300 rounded w-3/4 animate-pulse" />
            <div className="h-4 bg-gray-300 rounded w-full animate-pulse" />
            <div className="h-4 bg-gray-300 rounded w-2/3 animate-pulse" />
            <div className="flex space-x-4">
              <div className="h-10 bg-gray-300 rounded w-24 animate-pulse" />
              <div className="h-10 bg-gray-300 rounded w-32 animate-pulse" />
            </div>
          </div>
          <div className="h-64 bg-gray-300 rounded-xl animate-pulse" />
        </div>

        {/* Products skeleton */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-gray-200/50 rounded-lg p-4 animate-pulse"
            >
              <div className="h-32 bg-gray-300 rounded-lg mb-3" />
              <div className="h-4 bg-gray-300 rounded w-3/4 mb-2" />
              <div className="h-4 bg-gray-300 rounded w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CampaignContent() {
  const [campaigns, setCampaigns] = useState<HomeCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCampaigns = async () => {
      try {
        setLoading(true);
        const data = await getHomeCampaigns({ limit: 10 }); // Increased limit to show more campaigns
        const fetchedCampaigns = data.campaigns || [];
        setCampaigns(fetchedCampaigns);
      } catch (err) {
        console.error("Failed to fetch campaigns:", err);
        setError("Failed to load campaigns");
        setCampaigns([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCampaigns();
  }, []);

  if (loading) {
    return <CampaignSkeleton />;
  }

  if (error || campaigns.length === 0) {
    return null;
  }

  return (
    <div className="space-y-10">
      {/* Campaign Section Title */}
      <div className="text-center space-y-3">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-800">
          🎉 Special Campaigns & Offers
        </h2>
        <p className="text-sm md:text-base text-gray-600 max-w-2xl mx-auto">
          Don't miss out on our exclusive campaigns! Get amazing discounts and
          win exciting prizes with every purchase.
        </p>
      </div>

      <CampaignContent2 campaigns={campaigns} />
    </div>
  );
}

export function CampaignSection2() {
  return (
    <section className="py-6 bg-white">
      <div className="max-w-7xl mx-auto  sm:px-6 lg:px-8">
        <CampaignContent />
      </div>
    </section>
  );
}
