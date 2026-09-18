import type { MenuItem } from "@/types/sidebar";

// ═══════════════════════════════════════════════════════════════
// SIDEBAR NAVIGATION HELPERS — pure tree functions
// ═══════════════════════════════════════════════════════════════
// Kept out of the component so the "which branch is open" rules can be tested
// and so the search filter stays free of the side effects it used to have.

const pathOf = (href?: string) => href?.split("?")[0];

/**
 * Does this item's href correspond to the page currently open?
 * Mirrors the active-state rule MenuItem renders with.
 */
export function matchesPath(
  href: string | undefined,
  currentPath: string,
): boolean {
  const itemPath = pathOf(href);
  if (!itemPath || !currentPath) return false;
  if (href!.includes("?")) return currentPath === itemPath;
  return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
}

/**
 * Ids from the root down to the item for the current page, so the branch
 * containing it can be opened. The deepest (longest href) match wins — a broad
 * parent link like /admin must not beat /admin/order-management/orders.
 */
export function findActiveBranch(
  items: MenuItem[],
  currentPath: string,
): string[] {
  let bestTrail: string[] = [];
  let bestLength = -1;

  const walk = (nodes: MenuItem[], trail: string[]) => {
    for (const node of nodes) {
      const nextTrail = [...trail, node.id];
      const itemPath = pathOf(node.href);

      if (
        itemPath &&
        itemPath.length > bestLength &&
        matchesPath(node.href, currentPath)
      ) {
        bestLength = itemPath.length;
        bestTrail = nextTrail;
      }

      if (node.children?.length) walk(node.children, nextTrail);
    }
  };

  walk(items, []);
  return bestTrail;
}

/** Ids from the root down to `targetId` (inclusive), or [] when not found. */
export function getBranchPath(items: MenuItem[], targetId: string): string[] {
  const walk = (nodes: MenuItem[], trail: string[]): string[] | null => {
    for (const node of nodes) {
      const nextTrail = [...trail, node.id];
      if (node.id === targetId) return nextTrail;
      if (node.children?.length) {
        const found = walk(node.children, nextTrail);
        if (found) return found;
      }
    }
    return null;
  };

  return walk(items, []) ?? [];
}

/** Every id in the tree — used to open all branches that match a search. */
export function collectItemIds(items: MenuItem[]): string[] {
  const ids: string[] = [];
  const walk = (nodes: MenuItem[]) => {
    for (const node of nodes) {
      ids.push(node.id);
      if (node.children?.length) walk(node.children);
    }
  };
  walk(items);
  return ids;
}

/**
 * Keep items whose label matches, plus any ancestor that leads to a match.
 * Pure: the previous version scheduled setState from inside render, which
 * re-expanded the tree on every keystroke and never cleaned up afterwards.
 */
export function filterMenuItemsByQuery(
  items: MenuItem[],
  query: string,
): MenuItem[] {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return items;

  const filtered: MenuItem[] = [];

  for (const item of items) {
    const selfMatches = item.label.toLowerCase().includes(keyword);
    const matchingChildren = item.children
      ? filterMenuItemsByQuery(item.children, keyword)
      : [];

    if (selfMatches) {
      // Keep the whole subtree so a matched group can still be explored
      filtered.push(item);
    } else if (matchingChildren.length > 0) {
      filtered.push({ ...item, children: matchingChildren });
    }
  }

  return filtered;
}
