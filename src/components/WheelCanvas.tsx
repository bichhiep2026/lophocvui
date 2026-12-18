import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Student } from '../types';
import { soundManager } from '../utils/audio';
import { Play, Sparkles } from 'lucide-react';

interface WheelCanvasProps {
  students: Student[];
  isSpinning: boolean;
  onSpinStart: () => void;
  onSpinEnd: (winner: Student) => void;
  spinDurationSec?: number;
}

// 16 curated high-contrast vibrant slice colors
const SLICE_COLORS = [
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#F97316', // Orange
  '#6366F1', // Indigo
  '#14B8A6', // Teal
  '#E11D48', // Rose
  '#84CC16', // Lime
  '#0284C7', // Sky
  '#A855F7', // Violet
  '#D97706', // Yellow-amber
  '#059669', // Green
  '#4F46E5', // Indigo dark
];

export const WheelCanvas: React.FC<WheelCanvasProps> = ({
  students,
  isSpinning,
  onSpinStart,
  onSpinEnd,
  spinDurationSec = 5,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Rotation in radians
  const currentAngleRef = useRef<number>(0);
  const targetAngleRef = useRef<number>(0);
  const startAngleRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const animFrameIdRef = useRef<number | null>(null);
  const lastSliceIndexRef = useRef<number>(-1);
  const needleWobbleRef = useRef<number>(0);

  const [activeWinnerHighlight, setActiveWinnerHighlight] = useState<Student | null>(null);

  // Filter only active students
  const activeStudents = students.filter((s) => s.active);
  const totalCount = activeStudents.length;

  // Pointer position is at Top (3 * PI / 2, or -PI/2)
  const POINTER_ANGLE = (3 * Math.PI) / 2;

  // Draw wheel on canvas
  const drawWheel = useCallback((angle: number, wobble: number = 0) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(centerX, centerY) - 24;

    ctx.clearRect(0, 0, width, height);

    if (totalCount === 0) {
      // Empty wheel state
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 20px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Không có học sinh nào đang tham gia', centerX, centerY);
      ctx.restore();
      return;
    }

    const arcSize = (2 * Math.PI) / totalCount;

    // 1. Draw outer rim / metallic bezel with shadow
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 14, 0, 2 * Math.PI);
    const rimGradient = ctx.createRadialGradient(
      centerX,
      centerY,
      radius,
      centerX,
      centerY,
      radius + 16
    );
    rimGradient.addColorStop(0, '#1e293b');
    rimGradient.addColorStop(0.5, '#475569');
    rimGradient.addColorStop(0.8, '#cbd5e1');
    rimGradient.addColorStop(1, '#0f172a');
    ctx.fillStyle = rimGradient;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.restore();

    // 2. Draw Wheel Slices
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(angle);

    for (let i = 0; i < totalCount; i++) {
      const startArc = i * arcSize;
      const endArc = startArc + arcSize;
      const student = activeStudents[i];
      const sliceColor = SLICE_COLORS[i % SLICE_COLORS.length];

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, startArc, endArc);
      ctx.closePath();
      ctx.fillStyle = sliceColor;
      ctx.fill();

      // Divider line
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.stroke();

      // Text rendering
      ctx.save();
      ctx.rotate(startArc + arcSize / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      // Sizing based on total student count
      let fontSize = 15;
      if (totalCount > 40) fontSize = 11;
      else if (totalCount > 25) fontSize = 13;
      else if (totalCount > 15) fontSize = 15;
      else fontSize = 17;

      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
      ctx.shadowBlur = 4;
      ctx.font = `600 ${fontSize}px "Be Vietnam Pro", sans-serif`;

      // Text string: "12. Minh Khôi" or just name if short
      const labelText = `${student.number}. ${student.name}`;
      
      // Truncate if name is too long for the radius
      const maxTextWidth = radius - 55;
      let renderText = labelText;
      if (ctx.measureText(renderText).width > maxTextWidth) {
        while (ctx.measureText(renderText + '…').width > maxTextWidth && renderText.length > 2) {
          renderText = renderText.slice(0, -1);
        }
        renderText += '…';
      }

      ctx.fillText(renderText, radius - 18, 0);
      ctx.restore();
    }

    // 3. Draw outer peg dots
    for (let i = 0; i < totalCount; i++) {
      const pegAngle = i * arcSize;
      const pegX = (radius + 6) * Math.cos(pegAngle);
      const pegY = (radius + 6) * Math.sin(pegAngle);

      ctx.beginPath();
      ctx.arc(pegX, pegY, 3.5, 0, 2 * Math.PI);
      ctx.fillStyle = '#fef08a';
      ctx.shadowColor = '#eab308';
      ctx.shadowBlur = 4;
      ctx.fill();
    }

    ctx.restore(); // restore wheel rotation

    // 4. Draw Center Hub (Fixed metallic center disk)
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, 42, 0, 2 * Math.PI);
    const centerGrad = ctx.createRadialGradient(
      centerX - 10,
      centerY - 10,
      5,
      centerX,
      centerY,
      44
    );
    centerGrad.addColorStop(0, '#f8fafc');
    centerGrad.addColorStop(0.3, '#cbd5e1');
    centerGrad.addColorStop(0.7, '#475569');
    centerGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = centerGrad;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Center jewel core
    ctx.beginPath();
    ctx.arc(centerX, centerY, 24, 0, 2 * Math.PI);
    ctx.fillStyle = '#dc2626'; // Vibrant red button look
    ctx.fill();
    ctx.strokeStyle = '#fecaca';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();

    // 5. Draw Top Needle Pointer with dynamic wobble
    ctx.save();
    const needleTipY = centerY - radius + 12;
    const needleBaseY = centerY - radius - 26;
    
    ctx.translate(centerX, needleBaseY);
    ctx.rotate((wobble * Math.PI) / 180);

    ctx.beginPath();
    ctx.moveTo(0, needleTipY - needleBaseY); // tip pointing down into slice
    ctx.lineTo(-14, 0); // left base
    ctx.lineTo(14, 0); // right base
    ctx.closePath();

    // Golden red pointer gradient
    const needleGrad = ctx.createLinearGradient(-14, 0, 14, 0);
    needleGrad.addColorStop(0, '#ef4444');
    needleGrad.addColorStop(0.5, '#fef08a');
    needleGrad.addColorStop(1, '#dc2626');

    ctx.fillStyle = needleGrad;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Pointer pivot pin
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.restore();
  }, [totalCount, activeStudents]);

  // Handle Canvas Resize for Retina sharpness
  useEffect(() => {
    const handleResize = () => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) return;

      const size = Math.min(container.clientWidth, container.clientHeight, 640);
      const dpr = window.devicePixelRatio || 1;

      canvas.width = size * dpr;
      canvas.height = size * dpr;
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.scale(dpr, dpr);
      }
      drawWheel(currentAngleRef.current, needleWobbleRef.current);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [drawWheel]);

  // Re-render when active students count changes
  useEffect(() => {
    drawWheel(currentAngleRef.current, needleWobbleRef.current);
  }, [totalCount, drawWheel]);

  // Calculate current winning student at top pointer
  const getWinnerAtAngle = useCallback((angle: number): Student | null => {
    if (totalCount === 0) return null;
    const arcSize = (2 * Math.PI) / totalCount;
    // Normalize angle
    const normalized = (angle % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    // Relative angle to pointer at (3 * PI / 2)
    const relativeAngle = (POINTER_ANGLE - normalized + 4 * Math.PI) % (2 * Math.PI);
    const index = Math.floor(relativeAngle / arcSize) % totalCount;
    return activeStudents[index] || null;
  }, [activeStudents, totalCount]);

  // Spin animation trigger
  const spin = useCallback(() => {
    if (isSpinning || totalCount === 0) return;
    onSpinStart();

    const minRotations = 5;
    const maxRotations = 9;
    const extraTurns = minRotations + Math.random() * (maxRotations - minRotations);
    const randomOffset = Math.random() * 2 * Math.PI;

    startAngleRef.current = currentAngleRef.current % (2 * Math.PI);
    targetAngleRef.current = currentAngleRef.current + extraTurns * 2 * Math.PI + randomOffset;
    startTimeRef.current = performance.now();
    lastSliceIndexRef.current = -1;

    const duration = spinDurationSec * 1000;

    // Cubic-quintic easing for exciting buildup & dramatic slow deceleration
    const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 4.5);

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutQuint(progress);

      const currentAngle =
        startAngleRef.current + (targetAngleRef.current - startAngleRef.current) * easedProgress;
      currentAngleRef.current = currentAngle;

      // Calculate peg crossing for tick audio and pointer deflection
      const arcSize = (2 * Math.PI) / totalCount;
      const normalized = (currentAngle % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
      const relativeAngle = (POINTER_ANGLE - normalized + 4 * Math.PI) % (2 * Math.PI);
      const currentSliceIndex = Math.floor(relativeAngle / arcSize);

      if (currentSliceIndex !== lastSliceIndexRef.current) {
        lastSliceIndexRef.current = currentSliceIndex;
        // Sound tick based on remaining speed
        const speedFactor = 1 - progress;
        soundManager.playTick(speedFactor);
        // Needle deflects
        needleWobbleRef.current = -14;
      } else {
        // Needle springs back
        needleWobbleRef.current *= 0.82;
      }

      drawWheel(currentAngle, needleWobbleRef.current);

      if (progress < 1) {
        animFrameIdRef.current = requestAnimationFrame(animate);
      } else {
        needleWobbleRef.current = 0;
        drawWheel(targetAngleRef.current, 0);

        const winner = getWinnerAtAngle(targetAngleRef.current);
        if (winner) {
          setActiveWinnerHighlight(winner);
          soundManager.playCheer();
          onSpinEnd(winner);
        }
      }
    };

    animFrameIdRef.current = requestAnimationFrame(animate);
  }, [isSpinning, totalCount, onSpinStart, spinDurationSec, drawWheel, getWinnerAtAngle, onSpinEnd]);

  // Clean up animation on unmount
  useEffect(() => {
    return () => {
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-center w-full max-w-[560px] aspect-square mx-auto select-none"
    >
      {/* Outer ambient glow */}
      <div className="absolute inset-4 rounded-full bg-indigo-600/10 blur-2xl pointer-events-none -z-10" />

      {/* Main Wheel Canvas */}
      <canvas
        ref={canvasRef}
        className="block cursor-pointer drop-shadow-2xl"
        onClick={spin}
      />

      {/* Center Interactive Spin Button Overlay */}
      <button
        onClick={spin}
        disabled={isSpinning || totalCount === 0}
        aria-label="Quay vòng quay"
        className={`absolute z-10 w-24 h-24 rounded-full flex flex-col items-center justify-center font-bold text-white shadow-2xl transition-all duration-200 transform ${
          isSpinning
            ? 'opacity-85 scale-95 cursor-not-allowed bg-gradient-to-br from-amber-600 to-amber-800'
            : totalCount === 0
            ? 'opacity-40 cursor-not-allowed bg-slate-700'
            : 'bg-gradient-to-br from-red-500 via-rose-600 to-red-700 hover:scale-105 active:scale-95 hover:shadow-red-500/50 cursor-pointer border-4 border-amber-300'
        }`}
      >
        {isSpinning ? (
          <>
            <span className="text-xs uppercase tracking-wider text-amber-200 font-semibold">Đang quay</span>
            <span className="text-lg animate-pulse font-extrabold">...</span>
          </>
        ) : (
          <>
            <Play className="w-6 h-6 fill-white text-white translate-x-0.5" />
            <span className="text-sm font-extrabold tracking-wide uppercase mt-0.5">QUAY</span>
          </>
        )}
      </button>

      {/* Keyboard Space hint badge */}
      <div className="absolute -bottom-8 flex items-center gap-1.5 text-xs text-slate-400">
        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
        <span>Bấm vào giữa hoặc nhấn phím <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-700 rounded text-slate-200 font-mono text-[11px]">Space</kbd> để quay</span>
      </div>
    </div>
  );
};
