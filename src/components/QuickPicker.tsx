import React, { useState, useEffect } from 'react';
import { Student } from '../types';
import { soundManager } from '../utils/audio';
import {
  Shuffle,
  Sparkles,
  Award,
  Ticket,
  CheckCircle2,
  RotateCw,
  Users,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface QuickPickerProps {
  students: Student[];
  onSelectStudent: (student: Student) => void;
  onExcludeStudent?: (studentId: string) => void;
  onRestoreAll?: () => void;
}

interface DrawnRecord {
  id: string;
  student: Student;
  timestamp: number;
}

/**
 * 🎟️ Component hiển thị Lá Thăm May Mắn có tên học sinh được rút
 */
const LuckyDrawSlip: React.FC<{
  student: Student;
  isWinner: boolean;
  isRolling: boolean;
}> = ({ student, isWinner, isRolling }) => {
  return (
    <div
      className={`relative w-full max-w-lg mx-auto bg-gradient-to-br from-[#fffdf5] via-[#fefce8] to-[#fef08a] text-slate-900 rounded-3xl p-6 sm:p-8 border-4 border-amber-400 shadow-[0_15px_40px_rgba(245,158,11,0.25)] select-none transition-all duration-300 overflow-hidden ${
        isWinner
          ? 'scale-100 ring-4 ring-amber-400/50 shadow-amber-500/40 animate-scaleUp'
          : isRolling
          ? 'scale-95 opacity-90'
          : 'scale-100'
      }`}
    >
      {/* Decorative Ticket Punch Notches (Lỗ khuyết của lá thăm) */}
      <div className="absolute -left-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950 border-r-2 border-amber-400/80 shadow-inner" />
      <div className="absolute -right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-slate-950 border-l-2 border-amber-400/80 shadow-inner" />

      {/* Decorative Gold Inset Dashed Border (Đường chỉ thêu viền lá thăm) */}
      <div className="absolute inset-2 sm:inset-3 border-2 border-dashed border-amber-500/40 rounded-2xl pointer-events-none" />

      {/* Watermark Pattern Background */}
      <div className="absolute -right-6 -bottom-6 text-amber-500/10 pointer-events-none">
        <Ticket className="w-48 h-48 -rotate-12" />
      </div>

      {/* Header of the Lucky Slip */}
      <div className="relative z-10 flex items-center justify-between border-b-2 border-dashed border-amber-400/70 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center text-white shadow-md">
            <Ticket className="w-4 h-4" />
          </div>
          <div className="text-left">
            <div className="text-xs sm:text-sm font-black text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
              <span>LÁ THĂM MAY MẮN</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            </div>
            <div className="text-[11px] font-semibold text-slate-600">
              GV: Nguyễn Thị Bích Hiệp
            </div>
          </div>
        </div>

        {/* Student Number Bib Tag */}
        <div className="bg-amber-600 text-white px-3 py-1 rounded-xl text-xs sm:text-sm font-black shadow-sm font-mono tracking-wider">
          SỐ #{student.number}
        </div>
      </div>

      {/* Center of the Lucky Slip: STUDENT NAME PROMINENTLY DISPLAYED */}
      <div className="relative z-10 py-4 my-2 text-center">
        <div className="text-xs font-bold uppercase tracking-widest text-amber-700/80 mb-1 flex items-center justify-center gap-1.5">
          <Award className="w-3.5 h-3.5 text-amber-600" />
          <span>HỌC SINH ĐƯỢC RÚT TRÚNG THĂM</span>
        </div>

        <div
          className={`text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight drop-shadow-sm px-2 ${
            isRolling ? 'blur-[0.5px]' : ''
          }`}
        >
          {student.name}
        </div>
      </div>

      {/* Footer of the Lucky Slip */}
      <div className="relative z-10 pt-3 border-t-2 border-dashed border-amber-400/70 flex items-center justify-between text-xs text-slate-600">
        {/* Decorative Barcode */}
        <div className="flex flex-col items-start font-mono">
          <div className="tracking-widest font-bold text-[10px] text-slate-500">
            |||| || | |||| ||| |||
          </div>
          <span className="text-[10px] text-amber-800 font-bold">
            LOT-NO-{student.number.toString().padStart(2, '0')}
          </span>
        </div>

        {/* Classic Red Ink Stamp when Winner is Drawn */}
        {isWinner && (
          <div className="inline-flex items-center gap-1 px-3 py-1 rounded-xl border-2 border-rose-600 bg-rose-50 text-rose-600 font-extrabold text-xs -rotate-6 shadow-md shadow-rose-600/10 animate-bounce" style={{ animationDuration: '2s' }}>
            <span>★ ĐÃ RÚT THĂM ★</span>
          </div>
        )}
      </div>
    </div>
  );
};

export const QuickPicker: React.FC<QuickPickerProps> = ({
  students,
  onSelectStudent,
  onExcludeStudent,
  onRestoreAll,
}) => {
  const activeStudents = students.filter((s) => s.active);
  const [isRolling, setIsRolling] = useState(false);
  const [displayStudent, setDisplayStudent] = useState<Student | null>(
    activeStudents[0] || null
  );
  const [winner, setWinner] = useState<Student | null>(null);
  const [drawnLotsHistory, setDrawnLotsHistory] = useState<DrawnRecord[]>([]);

  useEffect(() => {
    if (!displayStudent && activeStudents.length > 0) {
      setDisplayStudent(activeStudents[0]);
    }
  }, [activeStudents, displayStudent]);

  const handleRoll = () => {
    if (isRolling || activeStudents.length === 0) return;

    setIsRolling(true);
    setWinner(null);
    let counter = 0;
    const totalFlips = 32;
    const intervalTime = 65;

    const interval = setInterval(() => {
      counter++;
      const randomIndex = Math.floor(Math.random() * activeStudents.length);
      const chosen = activeStudents[randomIndex];
      setDisplayStudent(chosen);
      soundManager.playTick(1 - counter / totalFlips);

      if (counter >= totalFlips) {
        clearInterval(interval);
        setIsRolling(false);
        setWinner(chosen);
        soundManager.playCheer();
        onSelectStudent(chosen);

        // Record in drawn lots history
        setDrawnLotsHistory((prev) => [
          {
            id: `drawn-${Date.now()}`,
            student: chosen,
            timestamp: Date.now(),
          },
          ...prev,
        ]);

        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.55 },
            colors: ['#f59e0b', '#ec4899', '#3b82f6', '#10b981', '#fbbf24'],
          });
        } catch {
          // Fallback
        }
      }
    }, intervalTime);
  };

  return (
    <div className="flex flex-col items-center justify-center p-4 sm:p-6 max-w-2xl mx-auto w-full space-y-6">
      {/* Header Info Banner */}
      <div className="w-full bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl text-center relative overflow-hidden">
        {/* Subtle Ambient Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-32 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider mb-2">
          <Ticket className="w-4 h-4 text-amber-500" />
          <span>Hòm Phiếu Rút Thăm Lớp Học · GV: Nguyễn Thị Bích Hiệp</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-2">
          Rút Thăm Gọi Tên Học Sinh
        </h2>

        <p className="text-xs sm:text-sm text-slate-400 mb-6 max-w-md mx-auto">
          Mỗi lần bấm, hệ thống sẽ bốc ngẫu nhiên một <strong className="text-amber-300">lá thăm may mắn</strong> chứa tên học sinh được chọn để lên bảng hoặc trả lời câu hỏi.
        </p>

        {/* 🎟️ PHẦN HIỂN THỊ LÁ THĂM CÓ TÊN HỌC SINH ĐƯỢC RÚT 🎟️ */}
        <div className="my-6">
          {activeStudents.length === 0 ? (
            <div className="p-8 bg-slate-950/80 border border-slate-800 rounded-2xl text-slate-400 text-sm">
              <p className="font-semibold text-rose-400 mb-2">
                Đã rút hết tất cả các lá thăm trong hòm!
              </p>
              <p className="text-xs text-slate-500 mb-4">
                Tất cả học sinh đã được gọi tên hoặc đang tạm ẩn.
              </p>
              {onRestoreAll && (
                <button
                  type="button"
                  onClick={() => {
                    onRestoreAll();
                    setWinner(null);
                  }}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition-all cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Bỏ lại tất cả 33 lá thăm vào hòm</span>
                </button>
              )}
            </div>
          ) : displayStudent ? (
            <LuckyDrawSlip
              student={displayStudent}
              isWinner={Boolean(winner)}
              isRolling={isRolling}
            />
          ) : null}
        </div>

        {/* Status info & Exclusion badge */}
        {winner && (
          <div className="flex flex-wrap items-center justify-center gap-3 my-4 animate-fadeIn">
            <div className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-emerald-950/70 border border-emerald-500/50 text-emerald-300 text-xs font-semibold rounded-2xl">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                Đã rút trúng bạn: <strong>{winner.name}</strong> (Số #{winner.number})
              </span>
            </div>

            {onExcludeStudent && (
              <button
                type="button"
                onClick={() => {
                  onExcludeStudent(winner.id);
                  setWinner(null);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-amber-300 text-xs font-bold rounded-2xl transition-colors cursor-pointer"
                title="Loại lá thăm này khỏi lượt rút tiếp theo"
              >
                <span>Loại bạn này khỏi hòm thăm</span>
              </button>
            )}
          </div>
        )}

        {/* Draw Button Controls */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRoll}
            disabled={isRolling || activeStudents.length === 0}
            className={`flex items-center gap-2.5 py-3.5 px-8 rounded-2xl font-black text-sm sm:text-base text-white shadow-xl transition-all cursor-pointer ${
              isRolling
                ? 'bg-slate-700 cursor-not-allowed opacity-75'
                : 'bg-gradient-to-r from-amber-500 via-rose-600 to-amber-600 hover:from-amber-400 hover:to-rose-500 shadow-rose-600/30 active:scale-95'
            }`}
          >
            <Shuffle className={`w-5 h-5 ${isRolling ? 'animate-spin' : ''}`} />
            <span>
              {isRolling
                ? 'Đang đảo và bốc lá thăm...'
                : winner
                ? 'RÚT LÁ THĂM TIẾP THEO'
                : 'BẤM ĐỂ RÚT LÁ THĂM MAY MẮN'}
            </span>
          </button>

          {activeStudents.length < students.length && onRestoreAll && (
            <button
              type="button"
              onClick={() => {
                onRestoreAll();
                setWinner(null);
              }}
              className="px-4 py-3 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold rounded-2xl transition-colors cursor-pointer inline-flex items-center gap-1.5"
            >
              <RotateCw className="w-3.5 h-3.5 text-indigo-400" />
              <span>Khôi phục 33 lá thăm</span>
            </button>
          )}
        </div>

        {/* Active students count footer */}
        <div className="flex items-center justify-center gap-2 text-xs text-slate-500 mt-4">
          <Users className="w-3.5 h-3.5 text-slate-400" />
          <span>
            Trong hòm thăm còn:{' '}
            <strong className="text-emerald-400 font-bold">
              {activeStudents.length}
            </strong>
            /{students.length} lá thăm
          </span>
        </div>
      </div>

      {/* 📋 KHAY HIỂN THỊ CÁC LÁ THĂM ĐÃ RÚT TRONG BUỔI HỌC 📋 */}
      {drawnLotsHistory.length > 0 && (
        <div className="w-full bg-slate-900/60 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
              <Ticket className="w-4 h-4 text-amber-500" />
              <span>Các lá thăm đã rút gần đây ({drawnLotsHistory.length})</span>
            </div>
            <button
              type="button"
              onClick={() => setDrawnLotsHistory([])}
              className="text-[11px] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
            >
              Xóa danh sách này
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
            {drawnLotsHistory.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between bg-slate-950/80 border border-amber-500/20 hover:border-amber-500/40 p-2.5 rounded-xl text-xs transition-colors"
              >
                <div className="flex items-center gap-2 truncate">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 font-bold text-[10px] flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="truncate">
                    <span className="font-bold text-white truncate block">
                      {item.student.name}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Số #{item.student.number}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] text-slate-500 shrink-0 font-mono">
                  {new Date(item.timestamp).toLocaleTimeString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
