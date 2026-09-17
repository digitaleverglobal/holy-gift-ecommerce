// ═══════════════════════════════════════════════════════════════
// SEGMENT IMAGE COVERAGE
// ═══════════════════════════════════════════════════════════════
// Segment artwork is all-or-nothing: either every active segment on a
// campaign carries an image or none of them do. A wheel where only some
// wedges are illustrated reads as broken to a customer, so the campaign
// is refused activation while the set is mixed.
//
// Editing stays unrestricted — you need to be able to add images one at
// a time to a campaign that already has segments. The gate sits at
// activation, which is the first moment the state becomes visible to
// anyone outside the admin.

/** Only the fields the rule needs — works on form state and DB rows alike. */
export interface SegmentImageInput {
  label?: string;
  image_url?: string | null;
  is_active?: boolean;
}

export interface SegmentImageCoverage {
  /** Active segments considered by the rule. */
  total: number;
  withImage: number;
  /** Labels of active segments still missing an image. */
  missing: string[];
  /** True when some active segments have an image and others don't. */
  isMixed: boolean;
  /** True when every active segment has one (and there is at least one). */
  isComplete: boolean;
}

const hasImage = (segment: SegmentImageInput) =>
  Boolean(segment.image_url && segment.image_url.trim());

export function getSegmentImageCoverage(
  segments: SegmentImageInput[],
): SegmentImageCoverage {
  const active = segments.filter((segment) => segment.is_active !== false);
  const withImage = active.filter(hasImage).length;
  const missing = active
    .filter((segment) => !hasImage(segment))
    .map((segment) => segment.label?.trim() || "Untitled segment");

  return {
    total: active.length,
    withImage,
    missing,
    isMixed: withImage > 0 && withImage < active.length,
    isComplete: active.length > 0 && withImage === active.length,
  };
}

/** Joins labels for a message, capping the list so it stays readable. */
function listLabels(labels: string[], max = 3): string {
  const shown = labels.slice(0, max).map((label) => `"${label}"`);
  const rest = labels.length - shown.length;
  if (rest > 0) shown.push(`and ${rest} more`);
  return shown.join(", ");
}

/**
 * The blocking message for a mixed campaign, or null when the set is
 * consistent. Shared by the activation guard and the admin warning so
 * both always say the same thing.
 */
export function getSegmentImageError(
  coverage: SegmentImageCoverage,
): string | null {
  if (!coverage.isMixed) return null;
  return `Segment images are all-or-nothing: ${coverage.withImage} of ${coverage.total} active segments have one. Add an image to ${listLabels(coverage.missing)}, or remove the images from the others.`;
}
