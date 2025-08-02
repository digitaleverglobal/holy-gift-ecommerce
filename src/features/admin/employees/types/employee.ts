export interface Admin {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: string;
  orderDistribution: number;
  followupDistribution: number;
  lastSeen: string;
  status: "active" | "inactive" | "suspended";
  avatar: string;
  createdAt: string;
  updatedAt: string;
}
