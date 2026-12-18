import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Student } from '../types';
import { soundManager } from '../utils/audio';
import confetti from 'canvas-confetti';
import {
  Play,
  RotateCcw,
  Trophy,
  Sparkles,
  Clock,
  Flame,
  Volume2,
  VolumeX,
  CheckCircle2,
  RotateCw,
} from 'lucide-react';

interface RabbitRaceProps {
  students: Student[];
  onFinishRace: (winner: Student, top3: Student[]) => void;
  onExcludeStudent: (studentId: string) => void;
  onRestoreAll?: () => void;
}

interface RabbitState {
  student: Student;
  distance: number; // 0 to 108 (100 is finish line, >100 is past finish)
  laneIndex: number;
  finalTargetDistance: number; // between 86 and 108 (winner is >= 106)
  wavePhase: number;
  waveAmp: number;
  isBursting: boolean;
  hopPhase: number;
  hopFrequency: number;
  color: string;
  finishRank: number | null;
}

const RABBIT_COLORS = [
  '#EF4444', '#F97316', '#F59E0B', '#10B981', '#06B6D4',
  '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#14B8A6',
  '#84CC16', '#E11D48', '#0284C7', '#A855F7', '#D97706',
  '#059669',
];

const FIXED_RACE_SECONDS = 5; // Exactly 5 seconds

/**
 * Runner Bunny Illustration exactly matching the user's reference image
 */
const RunnerBunnyIllustration: React.FC<{ bibNumber: number }> = ({ bibNumber }) => (
  <div className="relative w-48 h-32 mx-auto flex items-center justify-center">
    <svg viewBox="0 0 200 140" className="w-full h-full drop-shadow-2xl overflow-visible">
      {/* Speed lines behind tail */}
      <line x1="12" y1="62" x2="36" y2="62" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="20" y1="74" x2="42" y2="74" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="8" y1="84" x2="32" y2="84" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />

      {/* Fluffy tail */}
      <circle cx="48" cy="74" r="14" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />

      {/* Back Paw extended backwards */}
      <ellipse cx="44" cy="108" rx="8" ry="16" transform="rotate(-35 44 108)" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <ellipse cx="44" cy="112" rx="4" ry="7" transform="rotate(-35 44 108)" fill="#f472b6" />

      {/* Plump Body with blue shirt */}
      <ellipse cx="90" cy="78" rx="34" ry="24" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />

      {/* Blue shirt with bib number */}
      <ellipse cx="88" cy="78" rx="22" ry="20" fill="#3b82f6" stroke="#2563eb" strokeWidth="1.5" />
      {/* White circle on shirt */}
      <circle cx="88" cy="78" r="12" fill="#ffffff" />
      {/* Bib number */}
      <text x="88" y="82.5" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="900" fontFamily="monospace">
        {bibNumber}
      </text>

      {/* Front Paws reaching forward */}
      <ellipse cx="140" cy="98" rx="14" ry="7" transform="rotate(-15 140 98)" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <ellipse cx="143" cy="99" rx="6" ry="3.5" transform="rotate(-15 140 98)" fill="#f472b6" />

      <ellipse cx="160" cy="92" rx="14" ry="7" transform="rotate(-10 160 92)" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <ellipse cx="163" cy="93" rx="6" ry="3.5" transform="rotate(-10 160 92)" fill="#f472b6" />

      {/* Head */}
      <circle cx="145" cy="56" r="22" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />

      {/* Orange Headband with dot */}
      <path d="M 126 50 Q 146 44 165 52" stroke="#f97316" strokeWidth="6" strokeLinecap="round" fill="none" />
      <circle cx="146" cy="47" r="3" fill="#ef4444" />

      {/* Cute shiny anime eye */}
      <ellipse cx="152" cy="58" rx="4" ry="5.5" fill="#0f172a" />
      <circle cx="153.5" cy="56" r="2" fill="#ffffff" />
      <circle cx="150.5" cy="60" r="1" fill="#ffffff" />

      {/* Rosy Cheek */}
      <ellipse cx="158" cy="67" rx="5" ry="3.5" fill="#f472b6" opacity="0.6" />

      {/* Pink nose & smile */}
      <circle cx="165" cy="62" r="2" fill="#ef4444" />
      <path d="M 163 65 Q 166 68 168 65" stroke="#94a3b8" strokeWidth="1.2" fill="none" />

      {/* Ears angled backwards */}
      <path d="M 120 45 C 105 30, 95 10, 110 5 C 125 10, 126 30, 128 42 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <path d="M 118 40 C 108 28, 102 14, 112 10 C 122 14, 122 28, 124 38 Z" fill="#f472b6" />

      <path d="M 132 46 C 118 28, 108 8, 124 2 C 140 8, 138 28, 139 42 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <path d="M 130 40 C 120 26, 114 12, 125 8 C 136 12, 134 26, 135 38 Z" fill="#f472b6" />
    </svg>
  </div>
);

export const RabbitRace: React.FC<RabbitRaceProps> = ({
  students,
  onFinishRace,
  onExcludeStudent,
  onRestoreAll,
}) => {
  const activeStudents = students.filter((s) => s.active);

  // Race States
  const [raceState, setRaceState] = useState<'idle' | 'countdown' | 'racing' | 'finished'>('idle');
  const [countdownNum, setCountdownNum] = useState<number>(3);
  const [raceTimeRemaining, setRaceTimeRemaining] = useState<number>(FIXED_RACE_SECONDS);
  const [leaderboard, setLeaderboard] = useState<Student[]>([]);
  const [firstPlaceWinner, setFirstPlaceWinner] = useState<Student | null>(null);
  const [soundOn, setSoundOn] = useState<boolean>(true);

  // Canvas & Animation refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const rabbitsRef = useRef<RabbitState[]>([]);
  const raceStartTimeRef = useRef<number>(0);
  const hasRibbonSnappedRef = useRef<boolean>(false);

  // Initialize Rabbits with stochastic physics and guaranteed finish line sprint
  const initRabbits = useCallback(() => {
    hasRibbonSnappedRef.current = false;

    if (activeStudents.length === 0) {
      rabbitsRef.current = [];
      setLeaderboard([]);
      return;
    }

    // Shuffle active student indices to assign ranks randomly and fairly for this round
    const indices = activeStudents.map((_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }

    const winnerIdx = indices[0];
    const secondIdx = indices.length > 1 ? indices[1] : -1;
    const thirdIdx = indices.length > 2 ? indices[2] : -1;

    const initial: RabbitState[] = activeStudents.map((s, index) => {
      let finalTarget: number;
      if (index === winnerIdx) {
        // Winner is guaranteed to cross 100% at ~9.2s and reach ~107% at 10s!
        finalTarget = 106.5 + Math.random() * 2;
      } else if (index === secondIdx) {
        // Second place crosses right at 9.8s (101% - 102.5%)
        finalTarget = 101.5 + Math.random() * 1.5;
      } else if (index === thirdIdx) {
        // Third place finishes right at the finish line (99% - 100.5%)
        finalTarget = 99.5 + Math.random() * 1.5;
      } else {
        // Other rabbits staggered across 86% - 97%
        finalTarget = 86 + Math.random() * 11;
      }

      return {
        student: s,
        distance: 0,
        laneIndex: index,
        finalTargetDistance: finalTarget,
        wavePhase: Math.random() * Math.PI * 2,
        waveAmp: 3.5 + Math.random() * 4.5,
        isBursting: false,
        hopPhase: Math.random() * Math.PI * 2,
        hopFrequency: 16 + Math.random() * 6,
        color: RABBIT_COLORS[index % RABBIT_COLORS.length],
        finishRank: null,
      };
    });

    rabbitsRef.current = initial;
    setLeaderboard(activeStudents.slice(0, 5));
    setRaceTimeRemaining(FIXED_RACE_SECONDS);
  }, [activeStudents]);

  // Only re-initialize rabbits when idle or on mount, NEVER when finished (to protect winner display)
  useEffect(() => {
    if (raceState === 'idle') {
      initRabbits();
    }
  }, [students.length, raceState, initRabbits]);

  // Sync sound manager
  useEffect(() => {
    soundManager.enabled = soundOn;
  }, [soundOn]);

  // Trigger celebration effects
  const triggerCelebration = useCallback(() => {
    soundManager.playCheer();

    try {
      confetti({
        particleCount: 120,
        spread: 95,
        origin: { y: 0.5 },
        colors: ['#f59e0b', '#ec4899', '#3b82f6', '#10b981', '#8b5cf6', '#eab308'],
      });

      setTimeout(() => {
        confetti({
          particleCount: 80,
          angle: 60,
          spread: 75,
          origin: { x: 0.05, y: 0.6 },
          colors: ['#fbbf24', '#f43f5e', '#60a5fa'],
        });
        confetti({
          particleCount: 80,
          angle: 120,
          spread: 75,
          origin: { x: 0.95, y: 0.6 },
          colors: ['#34d399', '#a78bfa', '#f472b6'],
        });
      }, 300);

      setTimeout(() => {
        confetti({
          particleCount: 60,
          spread: 100,
          origin: { y: 0.35 },
          shapes: ['star', 'circle'],
          colors: ['#fef08a', '#eab308', '#ca8a04'],
        });
      }, 700);
    } catch {
      // Fallback
    }
  }, []);

  // Draw enhanced racetrack where BOTH the rabbit AND the student name run across the track
  const drawTrack = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    // Accurate logical CSS width and height
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // Precise DPI scaling
    ctx.clearRect(0, 0, width, height);

    const rabbits = rabbitsRef.current;
    if (rabbits.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 18px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Không có học sinh nào đang tham gia', width / 2, height / 2);
      ctx.restore();
      return;
    }

    const laneHeight = Math.max(height / rabbits.length, 56);
    const startX = 60; // Starting line inside visible bounds
    const finishX = width - 85; // Checkered finish line inside visible bounds
    const trackWidth = finishX - startX;

    // 1. Draw turf lanes
    for (let i = 0; i < rabbits.length; i++) {
      const y = i * laneHeight;
      ctx.fillStyle = i % 2 === 0 ? '#14532d' : '#166534';
      ctx.fillRect(0, y, width, laneHeight);

      // Subtle turf shade
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.06)';
      ctx.fillRect(0, y, width, laneHeight / 2);

      // Lane line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y + laneHeight);
      ctx.lineTo(width, y + laneHeight);
      ctx.stroke();

      // Left lane index reference
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '700 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${i + 1}`, 22, y + laneHeight / 2 + 4);
    }

    // 2. Draw Start Line
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(startX, height);
    ctx.stroke();

    // 3. Draw Distance Milestone Markers (25%, 50%, 75%)
    [0.25, 0.5, 0.75].forEach((pct) => {
      const markX = startX + trackWidth * pct;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(markX, 0);
      ctx.lineTo(markX, height);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${pct * 100}%`, markX, 18);
    });

    // 4. Draw Checkered Finish Line
    const checkSize = 14;
    const numRows = Math.ceil(height / checkSize);
    for (let r = 0; r < numRows; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
        ctx.fillRect(finishX + c * checkSize, r * checkSize, checkSize, checkSize);
      }
    }

    // Finish Red Ribbon (Snaps when crossed)
    if (!hasRibbonSnappedRef.current) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(finishX + 10, 0, 5, height);
    } else {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(finishX + 10, 0, 5, height * 0.3);
      ctx.fillRect(finishX + 10, height * 0.7, 5, height * 0.3);
    }

    // Finish Text Banner
    ctx.save();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 13px "Be Vietnam Pro", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 5;
    ctx.fillText('ĐÍCH', finishX + checkSize, height - 10);
    ctx.restore();

    // 5. Draw Rabbits AND Their Moving Student Name Badges Running Together!
    rabbits.forEach((r, idx) => {
      const centerY = idx * laneHeight + laneHeight / 2;
      // Both Rabbit and Name move together from startX towards finishX and past it!
      const rabbitX = startX + (r.distance / 100) * trackWidth;

      // --- MOVING STUDENT NAME BADGE (Runs attached directly above the rabbit!) ---
      ctx.save();
      ctx.font = '700 12px "Be Vietnam Pro", sans-serif';
      let nameText = `${r.student.number}. ${r.student.name}`;
      if (nameText.length > 17) {
        nameText = nameText.substring(0, 16) + '…';
      }
      const textWidth = ctx.measureText(nameText).width;
      const pillWidth = textWidth + 16;
      const pillHeight = 20;

      // Position pill centered directly above the running rabbit
      const pillX = rabbitX - pillWidth / 2;
      const pillY = centerY - 24;

      // Name pill background
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = r.isBursting ? '#f59e0b' : r.color;
      ctx.lineWidth = r.isBursting ? 2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillWidth, pillHeight, 10);
      ctx.fill();
      ctx.stroke();

      // Text inside pill
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 3;
      ctx.fillText(nameText, rabbitX, pillY + pillHeight / 2);
      ctx.restore();

      // --- DRAW ENLARGED BEAUTIFUL RABBIT SPRITE ---
      ctx.save();
      const hopOffset = Math.sin(r.hopPhase) * 9;
      ctx.translate(rabbitX, centerY - hopOffset);

      // Speed dust/flame trail when bursting
      if (r.isBursting || r.distance > 95) {
        ctx.save();
        ctx.fillStyle = 'rgba(251, 191, 36, 0.5)';
        ctx.beginPath();
        ctx.ellipse(-24, 6, 16, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '16px sans-serif';
        ctx.fillText('🥕', -36, -4);
        ctx.restore();
      }

      // Ground contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(0, hopOffset + 14, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 1. Fluffy White Cotton Tail
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-20, -2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 2. Back Running Paw
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(-10, 10, 7, 4, Math.PI / 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 3. Plump Soft Rabbit Body
      const bodyGrad = ctx.createRadialGradient(-4, -6, 4, 0, 0, 22);
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.8, '#f1f5f9');
      bodyGrad.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 4. Vibrant Colored Racing Bib / Vest
      ctx.fillStyle = r.color;
      ctx.beginPath();
      ctx.ellipse(-2, 0, 10, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Number on Racing Bib
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${r.student.number}`, -2, 0);

      // 5. Front Running Paw
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(12, 10, 6, 3.5, -Math.PI / 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.stroke();

      // 6. Cute Chubby Head
      const headGrad = ctx.createRadialGradient(16, -8, 2, 16, -6, 14);
      headGrad.addColorStop(0, '#ffffff');
      headGrad.addColorStop(0.85, '#f8fafc');
      headGrad.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.arc(16, -5, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 7. Rosy Cheeks
      ctx.fillStyle = 'rgba(244, 114, 182, 0.45)';
      ctx.beginPath();
      ctx.ellipse(20, 0, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // 8. Shiny Big Cartoon Eye
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(20, -7, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(21, -8, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(19.5, -6, 0.6, 0, Math.PI * 2);
      ctx.fill();

      // 9. Pink Button Nose
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(26, -3, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // 10. Long Beautiful Bouncing Rabbit Ears
      // Back Ear
      ctx.save();
      ctx.translate(10, -14);
      ctx.rotate(-Math.PI / 5 + Math.sin(r.hopPhase) * 0.12);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Front Ear
      ctx.save();
      ctx.translate(14, -14);
      ctx.rotate(-Math.PI / 6 + Math.sin(r.hopPhase) * 0.15);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.8, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#fbcfe8';
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 11. Crown if crossed first
      if (r.finishRank === 1 || r.distance >= 100) {
        ctx.font = '22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('👑', 16, -30);
      }

      ctx.restore();
    });

    ctx.restore();
  }, [rabbitsRef]);

  // Canvas auto-size
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = trackScrollContainerRef.current;
      if (!canvas || !container) return;

      const dpr = window.devicePixelRatio || 1;
      const width = container.clientWidth;
      const count = activeStudents.length;
      const height = Math.max(count * 56 + 30, 600);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      drawTrack();
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [drawTrack, activeStudents.length]);

  // Start 5-Second Race with Countdown
  const startRace = () => {
    if (raceState === 'racing' || activeStudents.length === 0) return;

    setFirstPlaceWinner(null);
    initRabbits();
    setRaceState('countdown');
    setCountdownNum(3);
    soundManager.playBeep(false);

    let count = 3;
    const countInterval = setInterval(() => {
      count--;
      if (count > 0) {
        setCountdownNum(count);
        soundManager.playBeep(false);
      } else {
        clearInterval(countInterval);
        setRaceState('racing');
        soundManager.playWhistle();
        raceStartTimeRef.current = performance.now();
      }
    }, 900);
  };

  // Main 5-Second Race Loop with REAL RANDOM DYNAMIC PHYSICS GUARANTEED TO RUN ACROSS & CROSS FINISH LINE
  useEffect(() => {
    if (raceState !== 'racing') return;

    let lastTime = performance.now();
    const totalDurationSeconds = FIXED_RACE_SECONDS; // 5 seconds

    const animate = (currentTime: number) => {
      const elapsedSeconds = (currentTime - raceStartTimeRef.current) / 1000;
      const delta = (currentTime - lastTime) / 1000;
      lastTime = currentTime;

      const remaining = Math.max(0, totalDurationSeconds - elapsedSeconds);
      setRaceTimeRemaining(remaining);

      const tNorm = Math.min(elapsedSeconds / totalDurationSeconds, 1.0);
      const rabbits = rabbitsRef.current;

      // Base athletic sprint progress curve from 0% to 100%
      const baseProgressPct = 100 * (0.72 * tNorm + 0.28 * Math.pow(tNorm, 1.35));
      const waveDecay = Math.max(0, 1 - Math.pow(tNorm, 1.6));

      // UPDATE STOCHASTIC PHYSICS FOR EVERY RABBIT & MOVING NAME
      rabbits.forEach((r) => {
        // Natural racing oscillation with multiple overtakes in first 7s, settling into final sprint
        const wave = Math.sin(tNorm * Math.PI * 3.5 + r.wavePhase) * r.waveAmp * waveDecay;
        const rawTargetDist = (baseProgressPct * (r.finalTargetDistance / 100)) + wave;

        // Guaranteed monotonic forward movement: never run backwards!
        const nextDist = Math.max(r.distance, Math.min(108, rawTargetDist));
        const currentSpeedVal = (nextDist - r.distance) / Math.max(delta, 0.001);

        r.isBursting =
          currentSpeedVal > (100 / FIXED_RACE_SECONDS) * 1.15 ||
          (tNorm > 0.8 && r.finalTargetDistance >= 100);
        r.distance = nextDist;
        r.hopPhase += delta * (r.isBursting ? 26 : r.hopFrequency);

        // Red ribbon snaps as the leading rabbit crosses the 100% finish line!
        if (r.distance >= 100) {
          if (!hasRibbonSnappedRef.current) {
            hasRibbonSnappedRef.current = true;
            soundManager.playBeep(true);
          }
          if (r.finishRank === null) {
            r.finishRank = 1;
          }
        }
      });

      // Update real-time Top 5 Leaderboard
      const sortedByDistance = [...rabbits].sort((a, b) => b.distance - a.distance);
      setLeaderboard(sortedByDistance.slice(0, 5).map((r) => r.student));

      // Auto-follow leading rabbit scroll
      if (trackScrollContainerRef.current) {
        const leader = sortedByDistance[0];
        if (leader) {
          const leaderY = leader.laneIndex * 56;
          const containerHeight = trackScrollContainerRef.current.clientHeight;
          const targetScroll = Math.max(0, leaderY - containerHeight / 2 + 28);
          trackScrollContainerRef.current.scrollTop += (targetScroll - trackScrollContainerRef.current.scrollTop) * 0.12;
        }
      }

      drawTrack();

      // Check if 5 seconds are completed
      if (elapsedSeconds < totalDurationSeconds) {
        animFrameIdRef.current = requestAnimationFrame(animate);
      } else {
        // EXACTLY 5 SECONDS FINISHED!
        setRaceState('finished');
        setRaceTimeRemaining(0);

        // Determine champion
        const finalLeaderboard = [...rabbits].sort((a, b) => b.distance - a.distance);
        const champion = finalLeaderboard[0].student;
        const podiumTop3 = finalLeaderboard.slice(0, 3).map((r) => r.student);

        finalLeaderboard[0].finishRank = 1;

        setFirstPlaceWinner(champion);

        // AUTOMATICALLY EXCLUDE SELECTED WINNER AS REQUESTED ("và loại bỏ tên đã chọn")
        onExcludeStudent(champion.id);

        // Celebratory Fanfare + Multi-Stage Confetti!
        triggerCelebration();
        onFinishRace(champion, podiumTop3);
      }
    };

    animFrameIdRef.current = requestAnimationFrame(animate);

    return () => {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, [raceState, drawTrack, onFinishRace, triggerCelebration, onExcludeStudent]);

  return (
    <div className="w-full max-w-6xl mx-auto flex flex-col space-y-4">
      {/* ======================================================== */}
      {/* 🌟 CASE 1: RACE FINISHED - MAIN SCREEN ONLY SHOWS WINNER 🌟 */}
      {/* "Hết thời gian chạy đua, màn hình chính chỉ hiện tên người về đích đầu tiên như ảnh tôi cung cấp" */}
      {/* ======================================================== */}
      {raceState === 'finished' && firstPlaceWinner ? (
        <div className="w-full min-h-[540px] flex flex-col items-center justify-center p-8 sm:p-14 my-auto bg-[#080d1a] border border-slate-800/80 rounded-3xl shadow-2xl relative overflow-hidden animate-scaleUp text-center select-none">
          {/* Subtle Ambient Glow */}
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Running Bunny Illustration from user's image */}
          <div className="relative z-10 mb-6 animate-bounce" style={{ animationDuration: '2.5s' }}>
            <RunnerBunnyIllustration bibNumber={firstPlaceWinner.number} />
          </div>

          {/* Golden Pill Capsule: ✨ VẬN ĐỘNG VIÊN VỀ ĐÍCH ĐẦU TIÊN! 🏆 */}
          <div className="relative z-10 inline-flex items-center gap-2.5 px-6 py-2 rounded-full border border-amber-400 bg-[#0d1424] shadow-[0_0_25px_rgba(245,158,11,0.35)] mb-4">
            <span className="text-amber-400 text-base sm:text-lg">✨</span>
            <span className="text-amber-300 font-extrabold text-xs sm:text-sm tracking-wider uppercase">
              VẬN ĐỘNG VIÊN VỀ ĐÍCH ĐẦU TIÊN!
            </span>
            <span className="text-amber-400 text-base sm:text-lg">🏆</span>
          </div>

          {/* Winning Student Name: GIGANTIC BOLD WHITE (matching screenshot exactly) */}
          <h1 className="relative z-10 text-5xl sm:text-6xl md:text-7xl font-extrabold text-white tracking-tight drop-shadow-md my-2">
            {firstPlaceWinner.name}
          </h1>

          {/* Orange/Amber Subtitle: Đang mở bảng câu hỏi thử thách... 🥕 */}
          <div className="relative z-10 flex items-center justify-center gap-2 text-base sm:text-lg font-bold text-orange-400 mb-8">
            <span>Đang mở bảng câu hỏi thử thách...</span>
            <span className="text-lg">🥕</span>
          </div>

          {/* Status info & Action Controls */}
          <div className="relative z-10 flex flex-col items-center gap-3 w-full">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 text-xs font-semibold rounded-2xl">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                Đã loại bạn <strong>{firstPlaceWinner.name}</strong> khỏi lượt sau (Còn lại <strong>{activeStudents.length}</strong>/{students.length} học sinh)
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
              <button
                type="button"
                onClick={startRace}
                disabled={activeStudents.length === 0}
                className="px-8 py-3.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-sm sm:text-base rounded-2xl shadow-xl shadow-emerald-600/30 transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>ĐUA LƯỢT TIẾP THEO (5 GIÂY)</span>
              </button>

              {onRestoreAll && (
                <button
                  type="button"
                  onClick={() => {
                    onRestoreAll();
                    setFirstPlaceWinner(null);
                    setRaceState('idle');
                  }}
                  className="px-5 py-3 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 text-xs sm:text-sm font-bold rounded-2xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCw className="w-4 h-4 text-indigo-400" />
                  <span>Khôi phục toàn bộ danh sách (33 bạn)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ======================================================== */
        /* 🏁 CASE 2: RACETRACK VIEW WITH RUNNING RABBITS & NAMES 🏁 */
        /* ======================================================== */
        <>
          {/* Race Top Banner & Control Deck */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-1">
                <Flame className="w-4 h-4 text-orange-500 animate-pulse" />
                <span>Đua Thỏ Về Đích · Thỏ Và Tên Học Sinh Chạy Về Đích</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                Đường Đua Thỏ Lớp Học
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1">
                <span>
                  Đang tham gia:{' '}
                  <strong className="text-emerald-400 font-bold">
                    {activeStudents.length}
                  </strong>
                  /{students.length} học sinh
                </span>

                {activeStudents.length < students.length && onRestoreAll && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreAll();
                        setFirstPlaceWinner(null);
                        setRaceState('idle');
                      }}
                      className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-bold transition-colors cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Khôi phục toàn bộ danh sách (33 bạn)</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Action Controls & 5s Timer Indicator */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Sound Toggle */}
              <button
                type="button"
                onClick={() => setSoundOn(!soundOn)}
                className={`p-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  soundOn
                    ? 'bg-slate-800 text-amber-400 border-slate-700 hover:bg-slate-750'
                    : 'bg-slate-900 text-slate-500 border-slate-800'
                }`}
                title={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
              >
                {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              {/* Race Timer Badge */}
              <div className="flex items-center gap-2 bg-slate-950 px-3.5 py-2 rounded-xl border border-amber-500/30 shadow-inner">
                <Clock className="w-4 h-4 text-amber-400 animate-spin" style={{ animationDuration: '4s' }} />
                <div className="text-xs">
                  <span className="text-slate-400">Thời gian: </span>
                  <strong className="font-mono text-amber-300 text-sm font-bold">
                    {raceState === 'racing'
                      ? `${raceTimeRemaining.toFixed(1)}s`
                      : `${FIXED_RACE_SECONDS}s`}
                  </strong>
                </div>
              </div>

              {/* Main Action Button */}
              {raceState === 'racing' || raceState === 'countdown' ? (
                <button
                  onClick={() => {
                    setRaceState('idle');
                    initRabbits();
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Dừng lại</span>
                </button>
              ) : (
                <button
                  onClick={startRace}
                  disabled={activeStudents.length === 0}
                  className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-sm font-extrabold shadow-lg shadow-emerald-600/30 transition-transform active:scale-95 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>BẮT ĐẦU ĐUA (5 GIÂY)</span>
                </button>
              )}
            </div>
          </div>

          {/* Live Top 5 Leaderboard Strip */}
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-amber-400 font-bold">
              <Trophy className="w-4 h-4 text-yellow-400" />
              <span>Dẫn đầu hiện tại:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {leaderboard.map((s, idx) => (
                <div
                  key={s.id}
                  className="flex items-center gap-1.5 bg-slate-800/90 border border-slate-700 px-3 py-1 rounded-lg text-xs"
                >
                  <span
                    className={`font-black text-[12px] w-4 text-center ${
                      idx === 0
                        ? 'text-yellow-400 font-extrabold'
                        : idx === 1
                        ? 'text-slate-300'
                        : idx === 2
                        ? 'text-amber-500'
                        : 'text-slate-400'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <span className="font-bold text-white truncate max-w-[120px]">
                    {s.name}
                  </span>
                  <span className="font-mono text-[10px] text-amber-300 bg-slate-900 px-1.5 py-0.5 rounded font-semibold">
                    #{s.number}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Racetrack Visual Container */}
          <div
            ref={trackScrollContainerRef}
            className="relative w-full rounded-2xl overflow-hidden border-2 border-slate-800 shadow-2xl bg-emerald-950/40 select-none max-h-[640px] overflow-y-auto"
          >
            {/* Countdown Overlay */}
            {raceState === 'countdown' && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
                <div className="text-center">
                  <div className="text-9xl font-black text-amber-400 animate-bounce tracking-widest drop-shadow-2xl">
                    {countdownNum}
                  </div>
                  <div className="text-xl font-bold text-white uppercase tracking-widest mt-3">
                    Chuẩn bị xuất phát cuộc đua 5 giây!
                  </div>
                </div>
              </div>
            )}

            {/* Live Race Progress Strip in Canvas Top */}
            {raceState === 'racing' && (
              <div className="sticky top-0 z-20 bg-slate-950/85 backdrop-blur-md px-4 py-1.5 border-b border-amber-500/30 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-amber-300 font-semibold">
                  <Flame className="w-3.5 h-3.5 text-orange-500 animate-pulse" />
                  <span>Cả thỏ và tên học sinh đang bứt tốc về đích...</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-48 bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700">
                    <div
                      className="bg-gradient-to-r from-amber-500 to-rose-500 h-full transition-all duration-100"
                      style={{
                        width: `${((FIXED_RACE_SECONDS - raceTimeRemaining) / FIXED_RACE_SECONDS) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="font-mono font-bold text-white">
                    {raceTimeRemaining.toFixed(1)}s còn lại
                  </span>
                </div>
              </div>
            )}

            {/* Main Canvas Track */}
            <canvas ref={canvasRef} className="block w-full" />
          </div>
        </>
      )}
    </div>
  );
};
