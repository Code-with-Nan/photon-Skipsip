import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Crown, Lock, Sparkles, Star } from 'lucide-react';
import type { Goal, SagaLevel } from '../types';
import { SAGA_LEVELS, formatINR, getGoalProgressPct } from '../data/sagaData';

interface SagaMapProps {
  goal: Goal;
  userName: string;
  onSelectLevel?: (level: SagaLevel) => void;
}

interface NodeCoord {
  x: number;
  y: number;
  startPct: number;
  endPct: number;
  pathD: string;
  labelAlign: 'left' | 'right' | 'top';
}

const SEGMENTS: NodeCoord[] = [
  {
    x: 210,
    y: 800,
    startPct: 0,
    endPct: 20,
    pathD: 'M 130 885 C 145 845, 175 820, 210 800',
    labelAlign: 'right',
  },
  {
    x: 430,
    y: 650,
    startPct: 20,
    endPct: 45,
    pathD: 'M 210 800 C 280 760, 445 730, 430 650',
    labelAlign: 'left',
  },
  {
    x: 175,
    y: 470,
    startPct: 45,
    endPct: 70,
    pathD: 'M 430 650 C 415 570, 190 550, 175 470',
    labelAlign: 'right',
  },
  {
    x: 425,
    y: 290,
    startPct: 70,
    endPct: 95,
    pathD: 'M 175 470 C 160 390, 440 370, 425 290',
    labelAlign: 'left',
  },
  {
    x: 300,
    y: 125,
    startPct: 95,
    endPct: 100,
    pathD: 'M 425 290 C 410 210, 345 165, 300 125',
    labelAlign: 'top',
  },
];

const FULL_PATH_D =
  'M 130 885 C 145 845, 175 820, 210 800 C 280 760, 445 730, 430 650 C 415 570, 190 550, 175 470 C 160 390, 440 370, 425 290 C 410 210, 345 165, 300 125';

export const SagaMap: React.FC<SagaMapProps> = ({ goal, userName, onSelectLevel }) => {
  const progressPct = getGoalProgressPct(goal);
  const segRefs = useRef<(SVGPathElement | null)[]>([]);
  const [pinPos, setPinPos] = useState<{ x: number; y: number }>({ x: 130, y: 885 });
  const [selectedLevel, setSelectedLevel] = useState<SagaLevel | null>(null);

  // Determine active segment & exact point on SVG path for the avatar pin
  useEffect(() => {
    const pct = Math.max(0, Math.min(100, progressPct));
    let segIdx = SEGMENTS.findIndex((s) => pct <= s.endPct);
    if (segIdx === -1) segIdx = SEGMENTS.length - 1;
    const seg = SEGMENTS[segIdx];
    const pathEl = segRefs.current[segIdx];
    if (!pathEl) return;

    const localRatio = Math.max(
      0,
      Math.min(1, (pct - seg.startPct) / Math.max(0.01, seg.endPct - seg.startPct))
    );
    const totalLen = pathEl.getTotalLength();
    const pt = pathEl.getPointAtLength(totalLen * localRatio);
    setPinPos({ x: pt.x, y: pt.y });
  }, [progressPct]);

  const activeNodeIdx = useMemo(() => {
    const idx = SAGA_LEVELS.findIndex((l) => progressPct < l.pct);
    return idx === -1 ? SAGA_LEVELS.length - 1 : idx;
  }, [progressPct]);

  const userInitial = (userName?.trim()[0] || 'S').toUpperCase();

  return (
    <div className="bento-card relative overflow-hidden rounded-3xl bg-white">
      {/* Top Map Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#18181B] bg-[#FFFBF5] px-5 py-3.5">
        <div>
          <h2 className="font-display text-xl font-bold text-[#18181B] sm:text-2xl">
            {goal.name} Saga
          </h2>
          <p className="text-xs font-medium text-zinc-600">
            5-Stage Journey · <span className="font-num font-bold text-[#18181B]">{formatINR(goal.savedAmount)}</span> of{' '}
            <span className="font-num font-bold text-[#18181B]">{formatINR(goal.targetAmount)}</span> banked
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-3 py-1 font-num text-sm font-bold text-[#18181B] shadow-[2px_2px_0px_#18181B]">
            {progressPct.toFixed(1)}% Complete
          </div>
        </div>
      </div>

      {/* Interactive Vertical S-Curve Saga Landscape */}
      <div className="relative w-full select-none overflow-hidden bg-[#DCFCE7]">
        {/* Hidden SVG measurement paths for exact Bezier interpolation */}
        <svg className="pointer-events-none absolute h-0 w-0 opacity-0" aria-hidden="true">
          {SEGMENTS.map((seg, i) => (
            <path
              key={i}
              ref={(el) => {
                segRefs.current[i] = el;
              }}
              d={seg.pathD}
            />
          ))}
        </svg>

        <svg
          viewBox="0 0 600 940"
          className="block h-auto w-full"
          role="img"
          aria-label={`Savings saga map for ${goal.name} at ${progressPct.toFixed(1)}% progress`}
        >
          <defs>
            {/* Zone 3: Golden Cloud Crown Peak */}
            <linearGradient id="zoneSummitGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FEF9C3" />
              <stop offset="100%" stopColor="#FDE047" />
            </linearGradient>
            {/* Zone 2: Warm Coral Sunset Canyon */}
            <linearGradient id="zoneCanyonGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFEDD5" />
              <stop offset="100%" stopColor="#FED7AA" />
            </linearGradient>
            {/* Zone 1: Sunny Mint Meadow */}
            <linearGradient id="zoneMeadowGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#DCFCE7" />
              <stop offset="100%" stopColor="#BBF7D0" />
            </linearGradient>
            {/* Completed Ribbon Gradient */}
            <linearGradient id="completedRoadGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#FF5A36" />
              <stop offset="55%" stopColor="#FF7A36" />
              <stop offset="100%" stopColor="#FACC15" />
            </linearGradient>
            {/* Node Gloss */}
            <linearGradient id="glossOverlay" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
              <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* ZONE 3: Golden Cloud Crown Peak (y = 0 to 255) */}
          <rect x="0" y="0" width="600" height="255" fill="url(#zoneSummitGrad)" />
          {/* Summit Sunburst Rays */}
          <circle cx="300" cy="120" r="110" fill="#FEF08A" opacity="0.7" />
          <circle cx="300" cy="120" r="76" fill="#FFFFFF" opacity="0.5" />
          {/* Summit Golden Mountain Silhouette */}
          <path
            d="M0 255 L110 170 L205 215 L300 135 L395 215 L490 165 L600 255 Z"
            fill="#FDE68A"
            stroke="#18181B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Fluffy Summit Clouds */}
          <g fill="#FFFFFF" stroke="#18181B" strokeWidth="2.5">
            <path d="M46 92 C46 78 60 68 74 72 C82 58 104 58 112 72 C126 70 138 80 138 92 Z" />
            <path d="M454 84 C454 70 468 60 482 64 C490 50 512 50 520 64 C534 62 546 72 546 84 Z" />
          </g>
          {/* Floating Summit Stars */}
          <g fill="#FFFFFF" stroke="#18181B" strokeWidth="2">
            <path d="M210 56 L215 68 L228 70 L218 79 L220 92 L210 85 L200 92 L202 79 L192 70 L205 68 Z" />
            <path d="M394 48 L398 58 L408 60 L400 67 L402 77 L394 72 L386 77 L388 67 L380 60 L390 58 Z" />
          </g>
          {/* Zone 3 Pill Tag */}
          <g transform="translate(18, 18)">
            <rect width="176" height="28" rx="10" fill="#FFFFFF" stroke="#18181B" strokeWidth="2" />
            <text x="12" y="18.5" fontSize="11.5" fontWeight="700" fill="#18181B" fontFamily="Fredoka, sans-serif">
              ZONE 3 · CROWN PEAK
            </text>
          </g>

          {/* ZONE 2: Warm Coral Sunset Canyon (y = 255 to 575) */}
          <rect x="0" y="255" width="600" height="320" fill="url(#zoneCanyonGrad)" />
          {/* Canyon Mesas */}
          <path
            d="M0 375 L80 345 L145 345 L180 385 L260 385 L310 340 L405 340 L440 375 L520 355 L600 385 L600 575 L0 575 Z"
            fill="#FDBA74"
            opacity="0.55"
          />
          <path
            d="M0 575 L0 480 L75 450 L130 450 L170 495 L440 495 L490 440 L555 440 L600 475 L600 575 Z"
            fill="#FB923C"
            opacity="0.28"
          />
          {/* Milestone Flags in Canyon */}
          <g stroke="#18181B" strokeWidth="2.5" strokeLinecap="round">
            <line x1="88" y1="452" x2="88" y2="412" />
            <path d="M88 412 L118 421 L88 430 Z" fill="#FF5A36" strokeLinejoin="round" />
            <line x1="518" y1="355" x2="518" y2="315" />
            <path d="M518 315 L548 324 L518 333 Z" fill="#FACC15" strokeLinejoin="round" />
          </g>
          {/* Glowing Canyon Bridge under Level 4 */}
          <g transform="translate(360, 294)">
            <rect x="0" y="16" width="128" height="14" rx="5" fill="#D97706" stroke="#18181B" strokeWidth="2" />
            <line x1="16" y1="6" x2="16" y2="16" stroke="#18181B" strokeWidth="2.5" />
            <line x1="64" y1="6" x2="64" y2="16" stroke="#18181B" strokeWidth="2.5" />
            <line x1="112" y1="6" x2="112" y2="16" stroke="#18181B" strokeWidth="2.5" />
            <path d="M8 8 Q64 2 120 8" fill="none" stroke="#18181B" strokeWidth="2.5" />
          </g>
          {/* Zone 2 Pill Tag */}
          <g transform="translate(18, 272)">
            <rect width="194" height="28" rx="10" fill="#FFFFFF" stroke="#18181B" strokeWidth="2" />
            <text x="12" y="18.5" fontSize="11.5" fontWeight="700" fill="#18181B" fontFamily="Fredoka, sans-serif">
              ZONE 2 · SUNSET CANYON
            </text>
          </g>

          {/* ZONE 1: Sunny Mint Meadow (y = 575 to 940) */}
          <rect x="0" y="575" width="600" height="365" fill="url(#zoneMeadowGrad)" />
          {/* Meadow Rolling Hills */}
          <path
            d="M0 720 Q150 660 320 715 T600 695 L600 940 L0 940 Z"
            fill="#86EFAC"
            opacity="0.55"
          />
          <path
            d="M0 845 Q190 795 370 845 T600 830 L600 940 L0 940 Z"
            fill="#4ADE80"
            opacity="0.45"
          />
          {/* Meadow Clouds */}
          <g fill="#FFFFFF" stroke="#18181B" strokeWidth="2">
            <path d="M448 616 C448 606 458 598 468 601 C474 590 492 590 498 601 C508 599 518 606 518 616 Z" />
          </g>
          {/* Meadow Stepping Stones & Sprouts */}
          <g>
            <ellipse cx="98" cy="755" rx="16" ry="8" fill="#E7E5E4" stroke="#18181B" strokeWidth="2" />
            <ellipse cx="132" cy="770" rx="12" ry="6" fill="#E7E5E4" stroke="#18181B" strokeWidth="2" />
            <ellipse cx="505" cy="778" rx="18" ry="9" fill="#E7E5E4" stroke="#18181B" strokeWidth="2" />
            {/* Cute Sprout 1 */}
            <path d="M510 715 V695" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M510 702 C500 694, 494 700, 502 708 Z" fill="#22C55E" stroke="#18181B" strokeWidth="2" />
            <path d="M510 698 C520 688, 528 696, 518 705 Z" fill="#22C55E" stroke="#18181B" strokeWidth="2" />
            {/* Cute Sprout 2 */}
            <path d="M90 845 V828" stroke="#18181B" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M90 834 C82 826, 76 832, 83 839 Z" fill="#22C55E" stroke="#18181B" strokeWidth="2" />
            <path d="M90 832 C98 824, 104 830, 96 837 Z" fill="#22C55E" stroke="#18181B" strokeWidth="2" />
          </g>
          {/* Zone 1 Pill Tag */}
          <g transform="translate(18, 592)">
            <rect width="184" height="28" rx="10" fill="#FFFFFF" stroke="#18181B" strokeWidth="2" />
            <text x="12" y="18.5" fontSize="11.5" fontWeight="700" fill="#18181B" fontFamily="Fredoka, sans-serif">
              ZONE 1 · MINT MEADOW
            </text>
          </g>

          {/* Zone Divider Borders */}
          <line x1="0" y1="255" x2="600" y2="255" stroke="#18181B" strokeWidth="2" strokeDasharray="8 6" opacity="0.3" />
          <line x1="0" y1="575" x2="600" y2="575" stroke="#18181B" strokeWidth="2" strokeDasharray="8 6" opacity="0.3" />

          {/* WINDING COBBLESTONE / RIBBON PATH */}
          {/* Outer Charcoal Shadow Road */}
          <path
            d={FULL_PATH_D}
            fill="none"
            stroke="#18181B"
            strokeWidth="28"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Upcoming Cream Road Base */}
          <path
            d={FULL_PATH_D}
            fill="none"
            stroke="#FFFBF5"
            strokeWidth="21"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Upcoming Dashed Track */}
          <path
            d={FULL_PATH_D}
            fill="none"
            stroke="#D6CFC2"
            strokeWidth="5"
            strokeDasharray="10 12"
            strokeLinecap="round"
          />

          {/* Completed Glowing Coral-Gold Segments */}
          {SEGMENTS.map((seg, i) => {
            const segRatio = Math.max(
              0,
              Math.min(1, (progressPct - seg.startPct) / Math.max(0.01, seg.endPct - seg.startPct))
            );
            if (segRatio <= 0) return null;
            return (
              <path
                key={`fill-${i}`}
                d={seg.pathD}
                fill="none"
                stroke="url(#completedRoadGrad)"
                strokeWidth="21"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray={`${segRatio * 100} 100`}
              />
            );
          })}

          {/* Start Pad at Bottom Left */}
          <g transform="translate(130, 885)">
            <circle r="16" fill="#FFFFFF" stroke="#18181B" strokeWidth="3" />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fontSize="10"
              fontWeight="800"
              fill="#18181B"
              fontFamily="Fredoka, sans-serif"
            >
              START
            </text>
          </g>

          {/* 5 LARGE 3D GLOSSY LEVEL NODES */}
          {SAGA_LEVELS.map((lvl, idx) => {
            const coord = SEGMENTS[idx];
            const isCompleted = progressPct >= lvl.pct;
            const isActiveTarget = !isCompleted && idx === activeNodeIdx;
            const thresholdInr = Math.ceil((lvl.pct / 100) * goal.targetAmount);
            const remainingInr = Math.max(0, thresholdInr - goal.savedAmount);
            const isSummit = lvl.level === 5;
            const nodeRadius = isSummit ? 38 : 31;

            const fillColor = isCompleted
              ? '#22C55E'
              : isActiveTarget
              ? '#FACC15'
              : '#F3F4F6';

            const labelX =
              coord.labelAlign === 'right'
                ? coord.x + nodeRadius + 16
                : coord.labelAlign === 'left'
                ? coord.x - nodeRadius - 16
                : coord.x;
            const labelY = coord.labelAlign === 'top' ? coord.y - nodeRadius - 56 : coord.y - 14;
            const anchor =
              coord.labelAlign === 'right'
                ? 'start'
                : coord.labelAlign === 'left'
                ? 'end'
                : 'middle';

            return (
              <g
                key={lvl.level}
                className="cursor-pointer"
                onClick={() => {
                  setSelectedLevel(lvl);
                  onSelectLevel?.(lvl);
                }}
              >
                {/* Pulsing ring for active target node */}
                {isActiveTarget && (
                  <circle
                    cx={coord.x}
                    cy={coord.y}
                    r={nodeRadius + 10}
                    fill="none"
                    stroke="#FF5A36"
                    strokeWidth="4"
                    className="animate-pulse-ring"
                    style={{ transformOrigin: `${coord.x}px ${coord.y}px` }}
                  />
                )}

                {/* 3D Bottom Lip Shadow */}
                <circle
                  cx={coord.x}
                  cy={coord.y + 6}
                  r={nodeRadius}
                  fill="#18181B"
                />

                {/* Main Circle */}
                <circle
                  cx={coord.x}
                  cy={coord.y}
                  r={nodeRadius}
                  fill={fillColor}
                  stroke="#18181B"
                  strokeWidth="3.5"
                />

                {/* Glossy Top Highlight */}
                <ellipse
                  cx={coord.x}
                  cy={coord.y - nodeRadius * 0.34}
                  rx={nodeRadius * 0.65}
                  ry={nodeRadius * 0.3}
                  fill="url(#glossOverlay)"
                />

                {/* Node Center Icon / Number */}
                {isCompleted ? (
                  <g transform={`translate(${coord.x - 13}, ${coord.y - 13})`}>
                    {isSummit ? (
                      <Crown className="h-[26px] w-[26px] text-white" strokeWidth={2.75} />
                    ) : (
                      <Check className="h-[26px] w-[26px] text-white" strokeWidth={3.25} />
                    )}
                  </g>
                ) : isActiveTarget ? (
                  <text
                    x={coord.x}
                    y={coord.y + 8}
                    textAnchor="middle"
                    fontSize={isSummit ? '24' : '22'}
                    fontWeight="700"
                    fill="#18181B"
                    fontFamily="Fredoka, sans-serif"
                  >
                    {lvl.level}
                  </text>
                ) : (
                  <g transform={`translate(${coord.x - 11}, ${coord.y - 12})`}>
                    <Lock className="h-[22px] w-[22px] text-amber-500" strokeWidth={2.5} />
                  </g>
                )}

                {/* 3 Tiny Golden Stars Underneath Completed Nodes */}
                {isCompleted && (
                  <g transform={`translate(${coord.x}, ${coord.y + nodeRadius + 15})`}>
                    {[-16, 0, 16].map((dx, sIdx) => (
                      <g key={sIdx} transform={`translate(${dx - 7}, -7)`}>
                        <Star className="h-3.5 w-3.5 fill-[#FACC15] text-[#18181B]" strokeWidth={2} />
                      </g>
                    ))}
                  </g>
                )}

                {/* Level Title & Unlock Pill Callout */}
                <g transform={`translate(${labelX}, ${labelY})`}>
                  <text
                    x="0"
                    y="0"
                    textAnchor={anchor}
                    fontSize="14.5"
                    fontWeight="700"
                    fill="#18181B"
                    fontFamily="Fredoka, sans-serif"
                  >
                    Lvl {lvl.level}: {lvl.title}
                  </text>
                  {isCompleted ? (
                    <text
                      x="0"
                      y="18"
                      textAnchor={anchor}
                      fontSize="12"
                      fontWeight="700"
                      fill="#15803D"
                      fontFamily="Space Grotesk, sans-serif"
                    >
                      Unlocked · {lvl.pct}% ({formatINR(thresholdInr)})
                    </text>
                  ) : (
                    <g
                      transform={`translate(${
                        anchor === 'end' ? -156 : anchor === 'middle' ? -78 : 0
                      }, 8)`}
                    >
                      <rect
                        width="156"
                        height="24"
                        rx="9"
                        fill={isActiveTarget ? '#FF5A36' : '#FFFFFF'}
                        stroke="#18181B"
                        strokeWidth="2"
                      />
                      <text
                        x="78"
                        y="16"
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="700"
                        fill={isActiveTarget ? '#FFFFFF' : '#18181B'}
                        fontFamily="Space Grotesk, sans-serif"
                      >
                        {formatINR(remainingInr)} to unlock
                      </text>
                    </g>
                  )}
                </g>
              </g>
            );
          })}

          {/* BOUNCING "YOU ARE HERE" AVATAR PIN ALONG THE CURVE */}
          <g
            style={{
              transform: `translate(${pinPos.x}px, ${pinPos.y}px)`,
              transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <g className="animate-bounce-pin" style={{ transform: 'translate(-50%, -100%)' }}>
              {/* Drop shadow on road */}
              <ellipse cx="0" cy="0" rx="13" ry="5" fill="#18181B" opacity="0.28" />
              {/* Pin Body */}
              <path
                d="M0 -6 L-15 -30 A19 19 0 1 1 15 -30 Z"
                fill="#FF5A36"
                stroke="#18181B"
                strokeWidth="3"
                strokeLinejoin="round"
              />
              {/* Avatar Initial Circle */}
              <circle cx="0" cy="-40" r="13" fill="#FFFBF5" stroke="#18181B" strokeWidth="2.5" />
              <text
                x="0"
                y="-35"
                textAnchor="middle"
                fontSize="14"
                fontWeight="700"
                fill="#18181B"
                fontFamily="Fredoka, sans-serif"
              >
                {userInitial}
              </text>
              {/* Floating "YOU ARE HERE" Tag */}
              <g transform="translate(-52, -88)">
                <rect
                  width="104"
                  height="22"
                  rx="8"
                  fill="#18181B"
                />
                <text
                  x="52"
                  y="14.5"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="#FACC15"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  letterSpacing="0.5"
                >
                  YOU ARE HERE
                </text>
              </g>
            </g>
          </g>
        </svg>

        {/* Optional Selected Level Inspector Footer */}
        {selectedLevel && (
          <div className="flex items-center justify-between gap-3 border-t-2 border-[#18181B] bg-[#FEF9C3] px-5 py-3">
            <div className="flex items-center gap-2.5 text-sm">
              <Sparkles className="h-4 w-4 shrink-0 text-[#FF5A36]" />
              <span className="font-display font-bold text-[#18181B]">
                Level {selectedLevel.level}: {selectedLevel.title}
              </span>
              <span className="hidden text-zinc-700 sm:inline">
                · {selectedLevel.subtitle} · Target{' '}
                <span className="font-num font-bold">
                  {formatINR((selectedLevel.pct / 100) * goal.targetAmount)}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedLevel(null)}
              className="rounded-lg border border-[#18181B] bg-white px-2.5 py-1 text-xs font-bold text-[#18181B] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
