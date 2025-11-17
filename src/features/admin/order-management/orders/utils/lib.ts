import { toast } from "sonner";
import { copyToClipboard } from "@/utils/copyUtils";

export function formatDate(dateString: Date): string {
  const date = new Date(dateString);

  // Get values
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0"); // month is 0-based
  const year = date.getFullYear();

  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");

  const ampm = hours >= 12 ? "pm" : "am";
  hours = hours % 12 || 12; // convert 0 -> 12

  return `${day}/${month}/${year} - ${hours}:${minutes}${ampm}`;
}
export const handleCopy = async (text: string): Promise<boolean> => {
  return await copyToClipboard(text);
};
