"use client";

import { useState, useEffect } from "react";
import { getHomeCampaigns, type HomeCampaign } from "@/lib/api/home-campaigns";
import CampaignContent2 from "./CampaignContent2";

function CampaignSkeleton() {
  return (
    <div className="space-y-10">
      {/* Campaign Section Title Skeleton */}
      <div className="text-center space-y-3">
        <div className="h-8 bg-gray-300 rounded w-80 mx-auto animate-pulse" />
        <div className="h-4 bg-gray-300 rounded w-96 max-w-2xl mx-auto animate-pulse" />
      </div>

      {/* Campaign Cards Skeleton */}
      <div className="space-y-8">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="grid grid-cols-1 md:grid-cols-5 gap-6 items-center bg-white rounded-lg p-6 shadow-sm border border-gray-300"
          >
            {/* Left: Image skeleton */}
            <div className="md:col-span-2">
              <div className="relative rounded-lg overflow-hidden bg-gray-200 h-60 md:h-72 animate-pulse" />
            </div>

            {/* Right: Content skeleton */}
            <div className="md:col-span-3 flex flex-col gap-3">
              {/* Title and description */}
              <div className="space-y-2">
                <div className="h-5 bg-gray-300 rounded w-3/4 animate-pulse" />
                <div className="h-4 bg-gray-300 rounded w-full animate-pulse" />
                <div className="h-4 bg-gray-300 rounded w-5/6 animate-pulse" />
              </div>

              {/* Products section */}
              <div className="space-y-2">
                <div className="h-4 bg-gray-300 rounded w-32 animate-pulse" />
                <div className="grid md:grid-cols-2 gap-2">
                  {[1, 2].map((j) => (
                    <div
                      key={j}
                      className="flex items-center gap-3 bg-gray-100 p-2.5 rounded-lg"
                    >
                      <div className="w-10 h-10 bg-gray-300 rounded animate-pulse" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 bg-gray-300 rounded w-3/4 animate-pulse" />
                        <div className="h-3 bg-gray-300 rounded w-1/2 animate-pulse" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Timer */}
              <div className="flex items-center gap-2">
                <div className="h-4 bg-gray-300 rounded w-16 animate-pulse" />
                <div className="h-4 bg-gray-300 rounded w-24 animate-pulse" />
              </div>

              {/* Button */}
              <div className="h-10 bg-gray-300 rounded-lg w-32 animate-pulse" />
            </div>
          </div>
        ))}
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
    <section className="py-6 md:py-10 ">
      <div className=" mx-auto  ">
        <CampaignContent />
      </div>
    </section>
  );
}
