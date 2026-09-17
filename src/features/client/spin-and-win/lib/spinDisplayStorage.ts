import type {
  SpinDisplayFrequency,
} from "@/features/admin/spin-and-win/types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// DISPLAY FREQUENCY GATE
// ═══════════════════════════════════════════════════════════════
// Controls whether the modal *auto-opens*. Nothing here affects whether
// a spin is allowed — that is decided entirely by the server. Clearing
// localStorage lets a visitor reopen the modal, but the spin endpoint
// will still refuse them if they've used their allowance.

const SEEN_KEY = "spin_and_win_seen";
const SESSION_KEY = "spin_and_win_session_seen";

interface SeenRecord {
  campaignId: string;
  lastShownAt: number;
}

function readSeen(): SeenRecord | null {
  try {
    const raw = window.localStorage.getItem(SEEN_KEY);
    return raw ? (JSON.parse(raw) as SeenRecord) : null;
  } catch {
    return null;
  }
}

/** Records that the modal was shown for this campaign. */
export function markCampaignSeen(campaignId: string): void {
  if (typeof window === "undefined") return;
  try {
    const record: SeenRecord = { campaignId, lastShownAt: Date.now() };
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(record));
    window.sessionStorage.setItem(SESSION_KEY, campaignId);
  } catch {
    // Private mode / storage disabled — the modal just shows again.
  }
}

/**
 * Whether the modal may auto-open right now, per the campaign's
 * configured frequency.
 */
export function shouldAutoOpen(params: {
  campaignId: string;
  frequency: SpinDisplayFrequency;
  periodHours: number;
}): boolean {
  if (typeof window === "undefined") return false;

  const { campaignId, frequency, periodHours } = params;

  switch (frequency) {
    case "every_visit":
      return true;

    case "once_per_session": {
      try {
        return window.sessionStorage.getItem(SESSION_KEY) !== campaignId;
      } catch {
        return true;
      }
    }

    case "once_per_customer": {
      const seen = readSeen();
      return !seen || seen.campaignId !== campaignId;
    }

    case "once_per_period": {
      const seen = readSeen();
      if (!seen || seen.campaignId !== campaignId) return true;
      const elapsedHours = (Date.now() - seen.lastShownAt) / (1000 * 60 * 60);
      return elapsedHours >= Math.max(0, periodHours);
    }

    default:
      return false;
  }
}

/** Remembers the phone/name so checkout can pick the reward up later. */
const IDENTITY_KEY = "spin_and_win_identity";

export function saveSpinIdentity(name: string, phone: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(IDENTITY_KEY, JSON.stringify({ name, phone }));
  } catch {
    // Non-fatal: the customer can still type their number at checkout.
  }
}

export function readSpinIdentity(): { name: string; phone: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(IDENTITY_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

// ── Won reward ────────────────────────────────────────────────
// Remembers *which* reward was won so the corner badge can ask the
// server about it on later page loads. Only the code is kept — every
// detail shown to the customer is re-fetched, so a reward that has been
// used, cancelled or expired stops appearing on its own.

const WON_REWARD_KEY = "spin_and_win_reward";

interface WonRewardRecord {
  code: string;
  phone: string;
}

export function saveWonReward(code: string, phone: string): void {
  if (typeof window === "undefined") return;
  try {
    const record: WonRewardRecord = { code, phone };
    window.localStorage.setItem(WON_REWARD_KEY, JSON.stringify(record));
  } catch {
    // Non-fatal: the reward still attaches by phone number at checkout.
  }
}

export function readWonReward(): WonRewardRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(WON_REWARD_KEY);
    const parsed = raw ? (JSON.parse(raw) as WonRewardRecord) : null;
    return parsed?.code && parsed?.phone ? parsed : null;
  } catch {
    return null;
  }
}

export function clearWonReward(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(WON_REWARD_KEY);
  } catch {
    // Nothing to do — the badge hides for this page load regardless.
  }
}

/**
 * Lets the corner badge react to a win straight away instead of waiting
 * for the next page load. The modal and the badge are siblings under the
 * launcher, so a window event is cheaper than threading state through.
 */
export const WON_REWARD_EVENT = "spin-and-win:reward-changed";

export function notifyWonRewardChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(WON_REWARD_EVENT));
}
