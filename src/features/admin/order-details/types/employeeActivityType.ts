// Activity interface matching your exact data structure
export type IActivity = {
  _id: string;
  user_id: {
    _id: string;
    name: string;
  };
  role: string;
  action_type: string;
  entity_type: string;
  entity_id: string;
  description: string;
  status: string;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
};
