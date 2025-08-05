export interface Campaign {
  id: string;
  title: string;
  translation: string;
  priority: number;
  description: string;
  campaignImage: string;
  coverImage: string;
  status: "active" | "private";
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  views: number;
  clicks: number;
  conversions: number;
}
