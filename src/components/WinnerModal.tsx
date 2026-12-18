import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Student } from '../types';
import { Award, UserMinus, RotateCcw, X, Play } from 'lucide-react';

interface WinnerModalProps {
  winner: Student | null;
  isOpen: boolean;
  onClose: () => void;
  onExcludeWinner: (studentId: string) => void;
  onSpinAgain: () => void;
}

export const WinnerModal: React.FC<WinnerModalProps> = ({
  winner,
  isOpen,
  onClose,
  onExcludeWinner,
  onSpinAgain,
}) => {
  useEffect(() => {
    if (isOpen && winner) {
      // Fire celebratory confetti cannon
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#f59e0b', '#ec4899', '#3b82f6', '#10b981', '#8b5cf6'],
        });

        const timer = setTimeout(() => {
          confetti({
            particleCount: 50,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: ['#fbbf24', '#f43f5e', '#60a5fa'],
          });
          confetti({
            particleCount: 50,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: ['#34d399', '#a78bfa', '#f472b6'],
          });
        }, 250);

        return () => clearTimeout(timer);
      } catch {
        // Fallback if canvas-confetti is not loaded
      }
    }
  }, [isOpen, winner]);

  if (!isOpen || !winner) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden p-6 text-center transform transition-all animate-scaleUp">
        {/* Subtle decorative glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="Đóng cửa sổ"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Trophy / Winner Icon */}
        <div className="mx-auto w-16 h-16 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 flex items-center justify-center shadow-lg shadow-amber-500/30 mb-4 animate-bounce">
          <Award className="w-9 h-9 text-slate-950" />
        </div>

        {/* Heading */}
        <div className="text-xs uppercase tracking-widest text-amber-400 font-bold mb-1">
          Chúc mừng học sinh may mắn
        </div>

        {/* Student Number Badge */}
        <div className="inline-block px-3 py-1 bg-slate-800 border border-slate-700 text-amber-300 text-xs font-semibold rounded-full mb-3">
          Số báo danh #{winner.number}
        </div>

        {/* Student Full Name */}
        <h2 className="text-3xl font-extrabold text-white tracking-tight mb-2 break-words">
          {winner.name}
        </h2>

        {/* Times called indicator */}
        <p className="text-xs text-slate-400 mb-6">
          Đã được gọi: <span className="font-semibold text-slate-200">{winner.timesCalled} lần</span> trong tiết học
        </p>

        {/* Action Buttons */}
        <div className="space-y-2.5">
          <button
            onClick={() => {
              onClose();
              onSpinAgain();
            }}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold rounded-xl shadow-lg shadow-red-600/30 transition-transform active:scale-98 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>Quay lượt tiếp theo</span>
          </button>

          <button
            onClick={() => {
              onExcludeWinner(winner.id);
              onClose();
            }}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-slate-800 hover:bg-slate-750 border border-slate-700 hover:border-slate-600 text-slate-200 text-sm font-medium rounded-xl transition-colors cursor-pointer"
          >
            <UserMinus className="w-4 h-4 text-rose-400" />
            <span>Loại khỏi vòng quay (nhường lượt cho bạn khác)</span>
          </button>

          <button
            onClick={onClose}
            className="w-full py-2 text-xs text-slate-400 hover:text-slate-300 transition-colors"
          >
            Giữ lại trong vòng quay và đóng
          </button>
        </div>
      </div>
    </div>
  );
};
