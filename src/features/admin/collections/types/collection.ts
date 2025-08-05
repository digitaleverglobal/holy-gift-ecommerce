export interface Collection {
  id: string;
  title: string;
  translation: string;
  priority: number;
  description: string;
  campaignImage: string;
  coverImage: string;
  status: "active" | "private" | "external";
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  items: number;
  views: number;
  engagement: number;
}
