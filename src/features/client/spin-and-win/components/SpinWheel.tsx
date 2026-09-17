"use client";

import { useId, useMemo } from "react";
import type { PublicSpinSegment } from "@/features/admin/spin-and-win/types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// SPIN WHEEL
// ═══════════════════════════════════════════════════════════════
// Presentation only. The winning segment is decided by the backend and
// passed in as `rotation`; this component just animates to it.
//
// Drawn as SVG rather than a conic-gradient so labels stay crisp at any
// size and can follow each slice's angle — which is what makes long
// Bangla reward names readable inside a narrow wedge.

/**
 * Alternating slice fills, used when the admin hasn't picked a colour.
 * Deep green against cream reads well in both light and dark surroundings
 * and keeps long labels legible.
 */
const DEFAULT_PALETTE = ["#146B3A", "#FBF7EC"];

/** Gold bezel tones. */
const GOLD_DARK = "#C9A227";
const GOLD_MID = "#E8C766";
const GOLD_LIGHT = "#FBEFC4";

const SIZE = 340;
const CENTER = SIZE / 2;
const BEZEL_OUTER = CENTER - 4;
const BEZEL_INNER = CENTER - 22;
const RADIUS = BEZEL_INNER - 4;
const HUB_RADIUS = 44;

// Each wedge is widest at the rim, so the label sits there where long
// Bangla names have room, and the artwork sits on the inner rim below it.
/** Distance from the rim down to the label's first line. */
const LABEL_INSET = 30;
/** Centre of the artwork, measured out from the wheel's centre. */
const IMAGE_CENTER_RADIUS = HUB_RADIUS + 27;
const MAX_IMAGE_SIZE = 34;

function polarToCartesian(angleDeg: number, radius: number) {
  // -90 so segment 0 starts at 12 o'clock.
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: CENTER + radius * Math.cos(rad),
    y: CENTER + radius * Math.sin(rad),
  };
}

function segmentPath(startAngle: number, endAngle: number) {
  const start = polarToCartesian(startAngle, RADIUS);
  const end = polarToCartesian(endAngle, RADIUS);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${CENTER} ${CENTER}`,
    `L ${start.x.toFixed(3)} ${start.y.toFixed(3)}`,
    `A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`,
    "Z",
  ].join(" ");
}

/**
 * Relative luminance of a hex colour, used to pick readable label text.
 * Keeps admin-chosen segment colours legible without manual config.
 */
function isLightColor(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

/**
 * Splits a label across up to two lines so wide wedges don't clip.
 * Bangla and English both break on spaces.
 */
function wrapLabel(label: string, segmentCount: number): string[] {
  const maxChars = segmentCount > 8 ? 10 : segmentCount > 6 ? 13 : 16;
  if (label.length <= maxChars) return [label];

  const words = label.split(" ");
  if (words.length === 1) {
    return [`${label.slice(0, maxChars - 1)}…`];
  }

  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current + " " + word).length <= maxChars) {
      current += " " + word;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === 1) break;
    }
  }
  if (current && lines.length < 2) lines.push(current);

  return lines.slice(0, 2);
}

interface SpinWheelProps {
  segments: PublicSpinSegment[];
  /** Accumulated rotation in degrees, driven by the parent. */
  rotation: number;
  isSpinning: boolean;
  /** Seconds the deceleration takes. */
  spinDurationSeconds?: number;
  /** Optional brand mark rendered in the centre hub. */
  logoUrl?: string;
}

export function SpinWheel({
  segments,
  rotation,
  isSpinning,
  spinDurationSeconds = 5,
  logoUrl,
}: SpinWheelProps) {
  // Gradient ids must be unique if two wheels ever mount together.
  const uid = useId().replace(/:/g, "");
  const sliceAngle = 360 / Math.max(1, segments.length);

  const slices = useMemo(
    () =>
      segments.map((segment, index) => {
        const start = index * sliceAngle;
        const mid = start + sliceAngle / 2;
        const color =
          segment.segment_color ||
          DEFAULT_PALETTE[index % DEFAULT_PALETTE.length];

        return {
          key: segment.id,
          path: segmentPath(start, start + sliceAngle),
          color,
          mid,
          textColor: isLightColor(color) ? "#0F4C2A" : "#FFFFFF",
          lines: wrapLabel(segment.label, segments.length),
          imageUrl: segment.image_url?.trim() || null,
        };
      }),
    [segments, sliceAngle],
  );

  // Artwork can only be as wide as the wedge is at that radius, so more
  // segments means a smaller mark rather than one that bleeds over its
  // neighbours.
  const imageSize = useMemo(() => {
    const chord =
      2 * IMAGE_CENTER_RADIUS * Math.sin((sliceAngle * Math.PI) / 360);
    return Math.min(MAX_IMAGE_SIZE, chord * 0.66);
  }, [sliceAngle]);

  // Decorative bulbs around the bezel.
  const bulbs = useMemo(() => {
    const count = Math.min(24, Math.max(12, segments.length * 2));
    const bulbRadius = (BEZEL_OUTER + BEZEL_INNER) / 2;
    return Array.from({ length: count }, (_, index) => {
      const point = polarToCartesian((360 / count) * index, bulbRadius);
      return { key: index, ...point };
    });
  }, [segments.length]);

  const fontSize = segments.length > 8 ? 10 : segments.length > 6 ? 11.5 : 13;

  return (
    // The SVG scales off its viewBox, so widening the box enlarges the
    // slices, labels and artwork together — no per-element sizing needed.
    <div className="relative mx-auto aspect-square w-full max-w-[340px] select-none sm:max-w-[390px] lg:max-w-[460px]">
      {/* Soft glow behind the wheel */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-4 rounded-full bg-amber-300/25 blur-2xl"
      />

      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="relative h-full w-full drop-shadow-[0_14px_30px_rgba(0,0,0,0.28)]"
        role="img"
        aria-label="Spin and win prize wheel"
      >
        <defs>
          <linearGradient id={`gold-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={GOLD_LIGHT} />
            <stop offset="45%" stopColor={GOLD_MID} />
            <stop offset="100%" stopColor={GOLD_DARK} />
          </linearGradient>
          <linearGradient id={`hub-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F3EEDF" />
          </linearGradient>
          <radialGradient id={`sheen-${uid}`} cx="0.5" cy="0.28" r="0.75">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
          </radialGradient>
        </defs>

        {/* ── Gold bezel ─────────────────────────────────────── */}
        <circle cx={CENTER} cy={CENTER} r={BEZEL_OUTER} fill={`url(#gold-${uid})`} />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={BEZEL_OUTER}
          fill="none"
          stroke={GOLD_DARK}
          strokeWidth={1.5}
          opacity={0.7}
        />
        {bulbs.map((bulb) => (
          <circle
            key={bulb.key}
            cx={bulb.x}
            cy={bulb.y}
            r={2.6}
            fill={GOLD_LIGHT}
            opacity={0.95}
          />
        ))}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={BEZEL_INNER}
          fill="#FFFFFF"
          stroke={GOLD_DARK}
          strokeWidth={1}
        />

        {/* ── Rotating slice group ───────────────────────────── */}
        <g
          style={{
            transform: `rotate(${rotation}deg)`,
            transformOrigin: `${CENTER}px ${CENTER}px`,
            transition: isSpinning
              ? `transform ${spinDurationSeconds}s cubic-bezier(0.16, 0.84, 0.16, 1)`
              : "none",
          }}
        >
          {slices.map((slice) => (
            <g key={slice.key}>
              <path
                d={slice.path}
                fill={slice.color}
                stroke="#FFFFFF"
                strokeWidth={2}
                strokeLinejoin="round"
              />
              {/* Artwork on the inner rim, under the label */}
              {slice.imageUrl && (
                <g
                  transform={`rotate(${slice.mid} ${CENTER} ${CENTER}) translate(${CENTER} ${CENTER - IMAGE_CENTER_RADIUS})`}
                >
                  <image
                    href={slice.imageUrl}
                    x={-imageSize / 2}
                    y={-imageSize / 2}
                    width={imageSize}
                    height={imageSize}
                    preserveAspectRatio="xMidYMid meet"
                  />
                </g>
              )}

              {/* Label runs outward along the slice's centre line */}
              <g
                transform={`rotate(${slice.mid} ${CENTER} ${CENTER}) translate(${CENTER} ${CENTER - RADIUS + LABEL_INSET})`}
              >
                {slice.lines.map((line, lineIndex) => (
                  <text
                    key={lineIndex}
                    x={0}
                    y={lineIndex * (fontSize + 2)}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    style={{
                      fill: slice.textColor,
                      fontSize,
                      fontWeight: 700,
                      letterSpacing: "0.01em",
                    }}
                  >
                    {line}
                  </text>
                ))}
              </g>
            </g>
          ))}

          {/* Sheen sits on top of the slices but rotates with them */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill={`url(#sheen-${uid})`}
            pointerEvents="none"
          />
        </g>

        {/* ── Centre hub (stationary) ────────────────────────── */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={HUB_RADIUS + 5}
          fill={`url(#gold-${uid})`}
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={HUB_RADIUS}
          fill={`url(#hub-${uid})`}
          stroke={GOLD_DARK}
          strokeWidth={1}
        />
        {logoUrl ? (
          <image
            href={logoUrl}
            x={CENTER - HUB_RADIUS * 0.68}
            y={CENTER - HUB_RADIUS * 0.68}
            width={HUB_RADIUS * 1.36}
            height={HUB_RADIUS * 1.36}
            preserveAspectRatio="xMidYMid meet"
          />
        ) : (
          <text
            x={CENTER}
            y={CENTER}
            textAnchor="middle"
            dominantBaseline="central"
            style={{
              fill: "#146B3A",
              fontSize: 15,
              fontWeight: 800,
              letterSpacing: "0.08em",
            }}
          >
            SPIN
          </text>
        )}

        {/* ── Pointer (stationary, marks the winning slice) ──── */}
        <g transform={`translate(${CENTER} 6)`}>
          <path
            d="M 0 30 L -13 2 A 14 14 0 1 1 13 2 Z"
            fill={`url(#gold-${uid})`}
            stroke={GOLD_DARK}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          <circle cx={0} cy={2} r={6} fill="#FFFFFF" opacity={0.9} />
        </g>
      </svg>
    </div>
  );
}

/**
 * Rotation needed to bring `targetIndex` under the top pointer.
 *
 * Slice centres sit at `(index + 0.5) * sliceAngle` clockwise from 12
 * o'clock, so rotating the wheel back by that amount lands it on the
 * pointer. Extra whole turns are added for the spin effect, and the
 * result is always greater than `currentRotation` so the wheel never
 * appears to rewind between spins.
 */
export function computeTargetRotation(
  targetIndex: number,
  segmentCount: number,
  currentRotation: number,
  fullTurns = 6,
): number {
  const sliceAngle = 360 / Math.max(1, segmentCount);
  // Land slightly off-centre so it looks organic rather than mechanical.
  const jitter = (Math.random() - 0.5) * sliceAngle * 0.5;
  const landing = -((targetIndex + 0.5) * sliceAngle) + jitter;

  // Advance past the current angle by at least `fullTurns` revolutions.
  const currentTurns = Math.floor(currentRotation / 360);
  return (currentTurns + fullTurns) * 360 + landing;
}
