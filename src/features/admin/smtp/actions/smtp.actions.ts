"use server";

import { revalidatePath } from "next/cache";

export async function revalidateEmailSettings() {
  revalidatePath("/admin/settings/email");
}
