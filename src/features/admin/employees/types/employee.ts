export interface Admin {
  _id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: string;
  orderDistribution: number;
  followupDistribution: number;
  lastSeen: string;
  isActive: boolean;
  avatar: string;
  createdAt: string;
  updatedAt: string;
}

export type PartialAdmin = Partial<Admin>;
