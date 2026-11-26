import { PERMISSIONS, type PermissionCode } from "./constants";

/**
 * Who may ADD each order-note type — any one listed code is enough. Shared
 * by every route that writes order notes (post-note, stuff-note). Types not
 * listed stay open to any admin.
 */
const NOTE_TYPE_PERMISSIONS: Record<string, readonly PermissionCode[]> = {
  order_note: [PERMISSIONS.ORDER.NOTE_ADD],
  staff_note: [PERMISSIONS.ORDER.STAFF_NOTE_ADD],
  packaging_note: [PERMISSIONS.ORDER.PACKING_NOTE_ADD],
  // Also written from the Follow-ups page.
  customer_note: [
    PERMISSIONS.ORDER.CUSTOMER_FEEDBACK_ADD,
    PERMISSIONS.FOLLOW_UPS.FOLLOW_UPS,
  ],
  // Saved right before a courier submission (single or bulk).
  courier_note: [
    PERMISSIONS.ORDER.SEND_TO_COURIER,
    PERMISSIONS.ORDER.BULK_COURIER_SUBMISSION,
  ],
};

export function permissionsToAddNote(
  noteType: string,
): readonly PermissionCode[] | undefined {
  return NOTE_TYPE_PERMISSIONS[noteType];
}
