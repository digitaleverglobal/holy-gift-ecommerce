"use client";

import React, { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, ExternalLink, Eye } from "lucide-react";
import { SocialLinksResponse, ISocialLink } from "../types/social-links.types";
import SocialIcon from "@/components/Shared/SocialIcon";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import SocialLinksModalSimple from "./SocialLinksModalSimple";

interface SocialLinksPageProps {
  socialLinksResponse: SocialLinksResponse;
}

const SocialLinksPage: React.FC<SocialLinksPageProps> = ({
  socialLinksResponse,
}) => {
  const [socialLinks, setSocialLinks] = useState<ISocialLink[]>(
    socialLinksResponse.data.social_links || []
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSocialLink, setEditingSocialLink] =
    useState<ISocialLink | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleAddNew = useCallback(() => {
    setEditingSocialLink(null);
    setIsModalOpen(true);
  }, []);

  const handleEdit = useCallback((socialLink: ISocialLink) => {
    setEditingSocialLink(socialLink);
    setIsModalOpen(true);
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/admin/social-links/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete social link");
      }

      setSocialLinks((prev) => prev.filter((link) => link.id !== id));
      toast.success("Social link deleted successfully");
    } catch (error) {
      toast.error("Failed to delete social link");
      console.error("Delete error:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleSave = useCallback(
    (savedSocialLink: ISocialLink) => {
      if (editingSocialLink) {
        // Update existing
        setSocialLinks((prev) =>
          prev.map((link) =>
            link.id === savedSocialLink.id ? savedSocialLink : link
          )
        );
      } else {
        // Add new
        setSocialLinks((prev) => [...prev, savedSocialLink]);
      }
      setIsModalOpen(false);
      setEditingSocialLink(null);
    },
    [editingSocialLink]
  );

  const capitalizePlatform = (platform: string) => {
    return platform.charAt(0).toUpperCase() + platform.slice(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Social Links
          </h1>
          <p className="text-muted-foreground">
            Manage your social media links that appear in the navigation.
          </p>
        </div>
        <Button onClick={handleAddNew} size="sm">
          <Plus className="h-4 w-4 " />
          Add Social Link
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Social Links ({socialLinks.length})</span>
            <Badge variant="secondary">
              {socialLinks.filter((link) => link.isActive).length} Active
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {socialLinks.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-muted-foreground mb-4">
                No social links configured yet.
              </div>
              <Button onClick={handleAddNew} variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Add First Social Link
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {socialLinks
                .sort((a, b) => a.priority - b.priority)
                .map((link) => (
                  <div
                    key={link.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-3">
                        <SocialIcon
                          name={link.platform}
                          className="h-6 w-6 text-gray-600"
                        />
                        <div>
                          <div className="font-medium">
                            {capitalizePlatform(link.platform)}
                          </div>
                          <div className="text-sm text-muted-foreground truncate max-w-[300px]">
                            {link.url}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge
                          variant={link.isActive ? "default" : "secondary"}
                          className={`text-xs ${
                            link.isActive
                              ? "bg-green-500"
                              : "bg-red-500 text-white"
                          }`}
                        >
                          {link.isActive ? "Active" : "Inactive"}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          Priority: {link.priority}
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(link.url, "_blank")}
                        title="Visit link"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(link)}
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isLoading}
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>
                              This will permanently delete the{" "}
                              {capitalizePlatform(link.platform)} social link.
                              This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDelete(link.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      <SocialLinksModalSimple
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingSocialLink(null);
        }}
        onSave={handleSave}
        socialLink={editingSocialLink}
        existingPlatforms={socialLinks
          .filter((link) => link.id !== editingSocialLink?.id && link.isActive)
          .map((link) => link.platform)}
      />
    </div>
  );
};

export default SocialLinksPage;
