// TypeScript interface for TemplateSelection
export interface ITemplateSelection {
  _id?: string;
  template_number: number;
  created_at?: Date;
  updated_at?: Date;
}
export interface ITemplateSelectionResponse {
  success: boolean;
  data: ITemplateSelection;
  timestamp?: string;
}
