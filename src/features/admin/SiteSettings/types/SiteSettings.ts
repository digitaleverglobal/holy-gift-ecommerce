export interface SiteSettings {
  _id?: string;
  googleTagManager?: {
    enabled: boolean;
    containerId?: string;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SiteSettingsFormData {
  googleTagManager: {
    enabled: boolean;
    containerId: string;
  };
}
