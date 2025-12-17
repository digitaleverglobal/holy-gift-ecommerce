"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Calendar,
  Eye,
  Image as ImageIcon,
  Clock,
  Globe,
  Package,
  Edit,
  Trash2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
} from "lucide-react";

import { Campaign } from "../types/campaign.types";
import { campaignsApi } from "../lib/api/campaign";
import { formatCurrency } from "@/utils/formatCurrency";
import { getFullUrl } from "@/lib/uploadToCloud";
import { FaWallet } from "react-icons/fa";

interface CampaignViewPageProps {
  campaign: Campaign;
}

interface ProductVariant {
  _id: string;
  SKU: string;
  regular_price: number;
  special_price?: number;
  stock: number;
  product_id: {
    _id: string;
    title: string;
    images?: string[];
  };
}

export default function CampaignViewPageNew({
  campaign,
}: CampaignViewPageProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [slugCopied, setSlugCopied] = useState(false);

  // Format date
  const formatDate = (dateString: string | Date) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Check if campaign is expired
  const isExpired =
    campaign.ending_date && new Date(campaign.ending_date) < new Date();

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "inactive":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
      case "expired":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300";
    }
  };

  // Handle delete campaign
  const handleDelete = async () => {
    if (
      !confirm(
        "Are you sure you want to delete this campaign? This action cannot be undone."
      )
    ) {
      return;
    }

    setIsDeleting(true);
    try {
      await campaignsApi.delete(campaign._id);
      toast.success("Campaign deleted successfully!");
      router.push("/admin/promotion-management/campaign/campaign-list");
    } catch (error: any) {
      console.error("Error deleting campaign:", error);
      toast.error(error.message || "Failed to delete campaign");
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle copy slug URL
  const handleCopySlug = async () => {
    const slug = (campaign as any).slug;
    if (slug) {
      try {
        await navigator.clipboard.writeText(
          `${
            process.env.NEXT_PUBLIC_BASE_URL || window.location.origin
          }/campaign/${slug}`
        );
        setSlugCopied(true);
        toast.success("Campaign URL copied to clipboard!");
        setTimeout(() => setSlugCopied(false), 2000);
      } catch (err) {
        toast.error("Failed to copy URL");
      }
    } else {
      toast.error("Campaign slug not found");
    }
  };

  // Handle preview
  const handlePreview = () => {
    const slug = (campaign as any).slug;
    if (slug) {
      window.open(`/campaign/${slug}`, "_blank");
    } else {
      toast.error("Campaign slug not found");
    }
  };

  // Navigate to next/previous cover image
  const nextCoverImage = () => {
    if (campaign.cover_images && campaign.cover_images.length > 1) {
      setCurrentImageIndex((prev) =>
        prev === campaign.cover_images!.length - 1 ? 0 : prev + 1
      );
    }
  };

  const prevCoverImage = () => {
    if (campaign.cover_images && campaign.cover_images.length > 1) {
      setCurrentImageIndex((prev) =>
        prev === 0 ? campaign.cover_images!.length - 1 : prev - 1
      );
    }
  };

  // Navigate to next/previous gallery image
  const [currentGalleryIndex, setCurrentGalleryIndex] = useState(0);

  const nextGalleryImage = () => {
    if (campaign.gallery_images && campaign.gallery_images.length > 1) {
      setCurrentGalleryIndex((prev) =>
        prev === campaign.gallery_images!.length - 1 ? 0 : prev + 1
      );
    }
  };

  const prevGalleryImage = () => {
    if (campaign.gallery_images && campaign.gallery_images.length > 1) {
      setCurrentGalleryIndex((prev) =>
        prev === 0 ? campaign.gallery_images!.length - 1 : prev - 1
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div>
            {/* <h1 className="text-2xl font-semibold ">
              {campaign.titles && campaign.titles.length > 0
                ? campaign.titles[0]
                : "Untitled Campaign"}
            </h1> */}
            {campaign.titles && campaign.titles.length > 0 ? (
              <p dangerouslySetInnerHTML={{ __html: campaign.titles[0] }} />
            ) : (
              "Untitled Campaign"
            )}
            <p className="text-muted-foreground">
              Campaign details and analytics
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopySlug}
            disabled={!(campaign as any).slug}
            className="border-purple-200 text-purple-700 hover:bg-purple-50"
          >
            {slugCopied ? (
              <Check className="h-4 w-4 mr-2 text-green-600" />
            ) : (
              <Copy className="h-4 w-4 mr-2" />
            )}
            Copy URL
          </Button>
          <Button
            variant="outline"
            onClick={handlePreview}
            disabled={!(campaign as any).slug}
            className="border-green-200 text-green-700 hover:bg-green-50"
          >
            <Eye className="h-4 w-4 mr-2" />
            Preview
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              router.push(
                `/admin/promotion-management/campaign/edit/${campaign._id}`
              )
            }
            className="border-blue-200 text-blue-700 hover:bg-blue-50"
          >
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
          <Button
            variant="outline"
            onClick={handleDelete}
            disabled={isDeleting}
            className="border-red-200 text-red-700 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            {isDeleting ? "Deleting..." : "Delete"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Campaign Status */}
          <Card className="border-2 border-purple-100 dark:border-purple-900">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-purple-600" />
                  Campaign Status
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge className={getStatusColor(campaign.status)}>
                    {campaign.status}
                  </Badge>
                  {isExpired && (
                    <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300">
                      Expired
                    </Badge>
                  )}
                  {campaign.is_show_home_page && (
                    <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300">
                      <Globe className="h-3 w-3 mr-1" />
                      Home Page
                    </Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">
                    Created Date
                  </Label>
                  <p className="text-sm">{formatDate(campaign.created_at)}</p>
                </div>
                {campaign.ending_date && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      End Date
                    </Label>
                    <p className="text-sm flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      {formatDate(campaign.ending_date)}
                    </p>
                  </div>
                )}
                {(campaign as any).countdown_duration && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      Countdown Timer Duration
                    </Label>
                    <p className="text-sm flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      {(campaign as any).countdown_duration}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Timer loops when it reaches zero
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Campaign Titles */}
          <Card className="border-2 border-green-100 dark:border-green-900">
            <CardHeader>
              <CardTitle>Campaign Titles</CardTitle>
            </CardHeader>
            <CardContent>
              {campaign.titles && campaign.titles.length > 0 ? (
                <div className="space-y-3">
                  {campaign.titles.map((title, index) => (
                    <div key={index} className="p-3 bg-muted rounded-lg">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-medium text-muted-foreground">
                          Title {index + 1}
                        </span>
                      </div>
                      <p
                        className="text-sm leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: title }}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground italic">
                  No titles provided
                </p>
              )}
            </CardContent>
          </Card>

          {/* Campaign Pricing */}
          <Card className="border-2 border-emerald-100 dark:border-emerald-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FaWallet className="h-5 w-5 text-emerald-600" />
                Campaign Pricing
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">
                    Regular Price
                  </Label>
                  <p className="text-md  text-emerald-600">
                    ৳{campaign.regular_price?.toFixed(2) || "0.00"}
                  </p>
                </div>
                {campaign.offer_price && (
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      Offer Price
                    </Label>
                    <p className="text-md  text-red-600">
                      ৳{campaign.offer_price.toFixed(2)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Save $
                      {(
                        (campaign.regular_price || 0) - campaign.offer_price
                      ).toFixed(2)}
                      (
                      {Math.round(
                        (((campaign.regular_price || 0) -
                          campaign.offer_price) /
                          (campaign.regular_price || 1)) *
                          100
                      )}
                      % off)
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Campaign Products */}
          <Card className="border-2 border-blue-100 dark:border-blue-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-blue-600" />
                Campaign Products ({campaign.product_variants?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!campaign.product_variants ||
              campaign.product_variants.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No products assigned to this campaign</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {campaign.product_variants.map(
                    (variant: any, index: number) => {
                      // Handle both populated objects and string IDs
                      if (typeof variant === "string") {
                        return (
                          <div
                            key={variant}
                            className="flex items-center space-x-3 p-3 border rounded-lg bg-blue-50 dark:bg-blue-950"
                          >
                            <div className="w-16 h-16 bg-gray-200 rounded-md flex items-center justify-center">
                              <Package className="w-8 h-8 text-gray-400" />
                            </div>
                            <div className="flex-1">
                              <p className="font-medium text-sm">
                                Product ID: {variant}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Product details not loaded
                              </p>
                            </div>
                          </div>
                        );
                      }

                      // Handle populated product variant objects
                      return (
                        <div
                          key={variant._id || index}
                          className="flex items-center space-x-3 p-3 border rounded-lg bg-blue-50 dark:bg-blue-950"
                        >
                          {variant.product_id?.images?.[0] ? (
                            <img
                              src={getFullUrl(variant.product_id.images[0])}
                              alt={variant.product_id.title}
                              className="w-16 h-16 object-cover rounded-md"
                            />
                          ) : (
                            <div className="w-16 h-16 bg-gray-200 rounded-md flex items-center justify-center">
                              <ImageIcon className="w-8 h-8 text-gray-400" />
                            </div>
                          )}
                          <div className="flex-1">
                            <p className="font-medium text-sm">
                              {variant.product_id?.title || "Unknown Product"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              SKU: {variant.SKU || "N/A"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Stock: {variant.stock || "N/A"}
                            </p>
                            <p className="text-sm font-semibold text-blue-600">
                              {variant.special_price || variant.regular_price
                                ? formatCurrency(
                                    variant.special_price ||
                                      variant.regular_price
                                  )
                                : "Price N/A"}
                            </p>
                          </div>
                          {variant.product_id?._id && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                window.open(
                                  `/admin/product-management/product/view/${variant.product_id._id}`,
                                  "_blank"
                                )
                              }
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Cover Content */}
          <Card className="border-2 border-orange-100 dark:border-orange-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5 text-orange-600" />
                Cover Content (
                {campaign.cover_content_type === "images"
                  ? "Images"
                  : "YouTube Videos"}
                )
                {campaign.cover_content_type === "images"
                  ? ` (${campaign.cover_images?.length || 0})`
                  : ` (${campaign.cover_youtube_urls?.length || 0})`}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {campaign.cover_content_type === "images" ? (
                // Cover Images Display
                !campaign.cover_images || campaign.cover_images.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <ImageIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p>No cover images uploaded</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Main Cover Image Display */}
                    <div className="relative">
                      <img
                        src={getFullUrl(
                          campaign.cover_images[currentImageIndex]
                        )}
                        alt={`Cover image ${currentImageIndex + 1}`}
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      {campaign.cover_images.length > 1 && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={prevCoverImage}
                            className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={nextCoverImage}
                            className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                          <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 bg-black/50 text-white px-2 py-1 rounded text-xs">
                            {currentImageIndex + 1} /{" "}
                            {campaign.cover_images.length}
                          </div>
                        </>
                      )}
                    </div>

                    {/* Cover Thumbnail Navigation */}
                    {campaign.cover_images.length > 1 && (
                      <div className="flex space-x-2 overflow-x-auto">
                        {campaign.cover_images.map((image, index) => (
                          <button
                            key={index}
                            onClick={() => setCurrentImageIndex(index)}
                            className={`flex-shrink-0 w-16 h-16 rounded-md border-2 overflow-hidden transition-all ${
                              index === currentImageIndex
                                ? "border-orange-500 ring-2 ring-orange-200"
                                : "border-gray-200 hover:border-orange-300"
                            }`}
                          >
                            <img
                              src={getFullUrl(image)}
                              alt={`Cover ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              ) : // YouTube Videos Display
              !campaign.cover_youtube_urls ||
                campaign.cover_youtube_urls.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Globe className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No YouTube URLs provided</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {campaign.cover_youtube_urls.map((url, index) => (
                    <div key={index} className="space-y-2">
                      <Label className="text-sm font-medium">
                        YouTube Video {index + 1}
                      </Label>
                      <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                        <Globe className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm flex-1 truncate">{url}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(url, "_blank")}
                        >
                          <ExternalLink className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Gallery Images */}
          <Card className="border-2 border-blue-100 dark:border-blue-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ImageIcon className="h-5 w-5 text-blue-600" />
                Gallery Images ({campaign.gallery_images?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!campaign.gallery_images ||
              campaign.gallery_images.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ImageIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No gallery images uploaded</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Main Gallery Image Display */}
                  <div className="relative">
                    <img
                      src={getFullUrl(
                        campaign.gallery_images[currentGalleryIndex]
                      )}
                      alt={`Gallery image ${currentGalleryIndex + 1}`}
                      className="w-full h-48 object-cover rounded-lg"
                    />
                    {campaign.gallery_images.length > 1 && (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={prevGalleryImage}
                          className="absolute left-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={nextGalleryImage}
                          className="absolute right-2 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                        <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 bg-black/50 text-white px-2 py-1 rounded text-xs">
                          {currentGalleryIndex + 1} /{" "}
                          {campaign.gallery_images.length}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Gallery Image Titles */}
                  {campaign.gallery_image_titles &&
                    campaign.gallery_image_titles.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">
                          Gallery Titles:
                        </Label>
                        {campaign.gallery_image_titles.map((title, index) => (
                          <div
                            key={index}
                            className="p-2 bg-muted rounded text-sm"
                          >
                            {index + 1}. {title}
                          </div>
                        ))}
                      </div>
                    )}

                  {/* Gallery Thumbnail Navigation */}
                  {campaign.gallery_images.length > 1 && (
                    <div className="flex space-x-2 overflow-x-auto">
                      {campaign.gallery_images.map((image, index) => (
                        <button
                          key={index}
                          onClick={() => setCurrentGalleryIndex(index)}
                          className={`flex-shrink-0 w-16 h-16 rounded-md border-2 overflow-hidden transition-all ${
                            index === currentGalleryIndex
                              ? "border-blue-500 ring-2 ring-blue-200"
                              : "border-gray-200 hover:border-blue-300"
                          }`}
                        >
                          <img
                            src={image}
                            alt={`Gallery ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Gallery Sections */}
          {campaign.gallery_sections &&
            campaign.gallery_sections.length > 0 && (
              <Card className="border-2 border-indigo-100 dark:border-indigo-900">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="h-5 w-5 text-indigo-600" />
                    Gallery Sections ({campaign.gallery_sections.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {campaign.gallery_sections.map((section, sectionIndex) => (
                    <div
                      key={sectionIndex}
                      className="border rounded-lg p-4 space-y-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">
                            Section {sectionIndex + 1}
                          </Badge>
                        </div>
                        {/* Display multiple titles */}
                        {section.titles && section.titles.length > 0 ? (
                          <div className="space-y-1">
                            {section.titles.map((title, titleIndex) => (
                              <h4
                                key={titleIndex}
                                className=" text-sm"
                                dangerouslySetInnerHTML={{ __html: title }}
                              />
                              //   {title}
                              // </h4>
                            ))}
                          </div>
                        ) : (
                          <h4 className="font-semibold text-lg">
                            {section.title}
                          </h4>
                        )}
                      </div>

                      {section.images && section.images.length > 0 ? (
                        <div className="grid grid-cols-2 gap-3">
                          {section.images.map((image, imageIndex) => (
                            <div key={imageIndex} className="space-y-2">
                              <img
                                src={getFullUrl(image)}
                                alt={`${section.title} image ${imageIndex + 1}`}
                                className="w-full h-24 object-cover rounded-lg border"
                              />
                              {section.image_titles &&
                                section.image_titles[imageIndex] && (
                                  <p className="text-xs text-muted-foreground text-center">
                                    {section.image_titles[imageIndex]}
                                  </p>
                                )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground italic">
                          No images in this section
                        </p>
                      )}

                      {/* Button Settings */}
                      {section.button_enabled && (
                        <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                          <Label className="text-sm font-medium">
                            Order Button Settings
                          </Label>
                          <div className="mt-2 space-y-1 text-sm">
                            <p>
                              <span className="font-medium">Text:</span>{" "}
                              {section.button_text || "অর্ডার করুন"}
                            </p>
                            <p>
                              <span className="font-medium">Position:</span>{" "}
                              {section.button_position === "top"
                                ? "Top of Gallery"
                                : "Bottom of Gallery"}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

          {/* Campaign Analytics */}
          {/* <Card className="border-2 border-green-100 dark:border-green-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-green-600" />
                Campaign Analytics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                  <Eye className="h-6 w-6 mx-auto mb-2 text-blue-600" />
                  <p className="text-2xl font-bold text-blue-600">
                    {campaign.views || 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Views</p>
                </div>
                <div className="text-center p-3 bg-purple-50 dark:bg-purple-950 rounded-lg">
                  <MousePointerClick className="h-6 w-6 mx-auto mb-2 text-purple-600" />
                  <p className="text-2xl font-bold text-purple-600">
                    {campaign.clicks || 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Clicks</p>
                </div>
              </div>
              <div className="text-center p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                <TrendingUp className="h-6 w-6 mx-auto mb-2 text-green-600" />
                <p className="text-2xl font-bold text-green-600">
                  {campaign.conversion_count || 0}
                </p>
                <p className="text-xs text-muted-foreground">Conversions</p>
              </div>

             
              {campaign.clicks && campaign.clicks > 0 ? (
                <div className="text-center p-3 bg-orange-50 dark:bg-orange-950 rounded-lg">
                  <p className="text-2xl font-bold text-orange-600">
                    {(
                      ((campaign.conversion_count || 0) / campaign.clicks) *
                      100
                    ).toFixed(1)}
                    %
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Conversion Rate
                  </p>
                </div>
              ) : (
                ""
              )}
            </CardContent>
          </Card> */}
        </div>
      </div>
    </div>
  );
}
