/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Student, HistoryRecord, AppMode } from './types';
import { getInitialStudents } from './data/defaultStudents';
import { WheelCanvas } from './components/WheelCanvas';
import { WinnerModal } from './components/WinnerModal';
import { StudentManagerModal } from './components/StudentManagerModal';
import { QuickPicker } from './components/QuickPicker';
import { GroupMaker } from './components/GroupMaker';
import { HistoryLog } from './components/HistoryLog';
import { RabbitRace } from './components/RabbitRace';
import { soundManager } from './utils/audio';
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Clock,
  Sparkles,
  Users,
  RotateCcw,
  UserCheck,
} from 'lucide-react';

const STORAGE_KEY_STUDENTS = 'vongquay_students_v1';
const STORAGE_KEY_HISTORY = 'vongquay_history_v1';
const STORAGE_KEY_CONFIG = 'vongquay_config_v1';

export default function App() {
  // Students state
  const [students, setStudents] = useState<Student[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_STUDENTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Fallback
    }
    return getInitialStudents();
  });

  // History state
  const [history, setHistory] = useState<HistoryRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_HISTORY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Fallback
    }
    return [];
  });

  // Navigation mode
  const [currentMode, setCurrentMode] = useState<AppMode>('wheel');

  // Modals
  const [winnerModalOpen, setWinnerModalOpen] = useState(false);
  const [currentWinner, setCurrentWinner] = useState<Student | null>(null);
  const [managerModalOpen, setManagerModalOpen] = useState(false);

  // Wheel Settings
  const [spinDuration, setSpinDuration] = useState<number>(5);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  // Save students to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_STUDENTS, JSON.stringify(students));
    } catch {
      // Fallback
    }
  }, [students]);

  // Save history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(history));
    } catch {
      // Fallback
    }
  }, [history]);

  // Sync sound manager enabled
  useEffect(() => {
    soundManager.enabled = soundEnabled;
  }, [soundEnabled]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const showNotification = (msg: string) => {
    setNoticeMessage(msg);
    setTimeout(() => {
      setNoticeMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Wheel spin handlers
  const handleSpinStart = () => {
    setIsSpinning(true);
    setWinnerModalOpen(false);
  };

  const handleSpinEnd = (winner: Student) => {
    setIsSpinning(false);
    setCurrentWinner(winner);
    setWinnerModalOpen(true);

    // Update times called
    setStudents((prev) =>
      prev.map((s) =>
        s.id === winner.id ? { ...s, timesCalled: s.timesCalled + 1 } : s
      )
    );

    // Append to history
    const newRecord: HistoryRecord = {
      id: `history-${Date.now()}`,
      studentId: winner.id,
      studentName: winner.name,
      studentNumber: winner.number,
      timestamp: Date.now(),
      mode: 'wheel',
    };
    setHistory((prev) => [newRecord, ...prev]);
  };

  const handleQuickSelect = (chosen: Student) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === chosen.id ? { ...s, timesCalled: s.timesCalled + 1 } : s
      )
    );

    const newRecord: HistoryRecord = {
      id: `history-${Date.now()}`,
      studentId: chosen.id,
      studentName: chosen.name,
      studentNumber: chosen.number,
      timestamp: Date.now(),
      mode: 'quick',
    };
    setHistory((prev) => [newRecord, ...prev]);
  };

  const handleRaceFinish = (winner: Student, _podium: Student[]) => {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === winner.id ? { ...s, timesCalled: s.timesCalled + 1 } : s
      )
    );

    const newRecord: HistoryRecord = {
      id: `history-${Date.now()}`,
      studentId: winner.id,
      studentName: winner.name,
      studentNumber: winner.number,
      timestamp: Date.now(),
      mode: 'race',
    };
    setHistory((prev) => [newRecord, ...prev]);
  };

  // Exclude winner from future spins in current session
  const handleExcludeWinner = (studentId: string) => {
    const student = students.find((s) => s.id === studentId);
    if (!student) return;

    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, active: false } : s))
    );

    showNotification(`Đã tạm ẩn bạn "${student.name}" khỏi vòng quay.`);
  };

  // Restore all excluded students
  const handleRestoreAll = () => {
    setStudents((prev) => prev.map((s) => ({ ...s, active: true })));
    showNotification('Đã kích hoạt lại toàn bộ học sinh vào vòng quay.');
  };

  const activeStudentsCount = useMemo(
    () => students.filter((s) => s.active).length,
    [students]
  );

  // Keyboard shortcut: Spacebar to spin
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && currentMode === 'wheel') {
        const target = e.target as HTMLElement;
        if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

        if (!isSpinning && !winnerModalOpen && !managerModalOpen) {
          e.preventDefault();
          // Find spin button and click or trigger
          const spinBtn = document.querySelector('button[aria-label="Quay vòng quay"]') as HTMLButtonElement | null;
          if (spinBtn) {
            spinBtn.click();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentMode, isSpinning, winnerModalOpen, managerModalOpen]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Bar strictly following Top Bar Contract (1 line wordmark - 4 nav links - 1 primary CTA) */}
      <header className="flex items-center justify-between gap-8 px-6 py-3.5 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md sticky top-0 z-30">
        {/* Zone 1: Single brand zone with teacher name */}
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-rose-600 flex items-center justify-center font-black text-slate-950 text-sm shadow-md shadow-rose-600/20">
            33
          </div>
          <div className="flex flex-col">
            <span className="text-sm sm:text-base font-bold tracking-tight text-white leading-tight">
              LỚP HỌC SÔI ĐỘNG
            </span>
            <span className="text-[11px] text-amber-400 font-semibold leading-tight">
              GV: Nguyễn Thị Bích Hiệp
            </span>
          </div>
        </div>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="flex items-center gap-6 text-sm font-medium text-slate-300">
          <button
            onClick={() => setCurrentMode('wheel')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentMode === 'wheel'
                ? 'text-amber-400 font-semibold'
                : 'hover:text-white'
            }`}
          >
            Vòng quay
          </button>
          <button
            onClick={() => setCurrentMode('race')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentMode === 'race'
                ? 'text-amber-400 font-semibold'
                : 'hover:text-white'
            }`}
          >
            Đua thỏ
          </button>
          <button
            onClick={() => setCurrentMode('quick')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentMode === 'quick'
                ? 'text-amber-400 font-semibold'
                : 'hover:text-white'
            }`}
          >
            Rút thăm
          </button>
          <button
            onClick={() => setCurrentMode('groups')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentMode === 'groups'
                ? 'text-amber-400 font-semibold'
                : 'hover:text-white'
            }`}
          >
            Chia nhóm
          </button>
          <button
            onClick={() => setCurrentMode('history')}
            className={`transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentMode === 'history'
                ? 'text-amber-400 font-semibold'
                : 'hover:text-white'
            }`}
          >
            Lịch sử ({history.length})
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setManagerModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Danh sách ({activeStudentsCount}/{students.length})</span>
          </button>
        </div>
      </header>

      {/* Notification Toast */}
      {noticeMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-slate-900 border border-indigo-500/50 text-indigo-200 text-xs px-4 py-2.5 rounded-xl shadow-2xl animate-fadeIn">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>{noticeMessage}</span>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col justify-center items-center p-4 sm:p-6 w-full max-w-6xl mx-auto">
        {currentMode === 'wheel' && (
          <div className="w-full flex flex-col items-center justify-center space-y-4">
            {/* Classroom Header Banner */}
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Vòng quay may mắn
              </h1>
              <p className="text-sm font-semibold text-amber-400 mt-0.5">
                GV: Nguyễn Thị Bích Hiệp
              </p>
            </div>

            {/* Quick status kicker */}
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span>Đang tham gia: <strong className="text-emerald-400">{activeStudentsCount}</strong> / {students.length} bạn</span>
              {activeStudentsCount < students.length && (
                <>
                  <span aria-hidden="true">·</span>
                  <button
                    onClick={handleRestoreAll}
                    className="text-indigo-400 hover:text-indigo-300 font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Kích hoạt lại tất cả
                  </button>
                </>
              )}
            </div>

            {/* The Main Wheel */}
            <WheelCanvas
              students={students}
              isSpinning={isSpinning}
              onSpinStart={handleSpinStart}
              onSpinEnd={handleSpinEnd}
              spinDurationSec={spinDuration}
            />

            {/* Teacher Toolbar (Speed, Sound, Fullscreen, Quick Actions) */}
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 p-2 bg-slate-900/80 border border-slate-800 rounded-2xl shadow-lg">
              {/* Duration Segmented Control */}
              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800/80">
                <span className="text-[11px] text-slate-400 px-2 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-500" />
                  <span>Tốc độ:</span>
                </span>
                {[
                  { sec: 3, label: 'Nhanh (3s)' },
                  { sec: 5, label: 'Chuẩn (5s)' },
                  { sec: 8, label: 'Hồi hộp (8s)' },
                ].map((item) => (
                  <button
                    key={item.sec}
                    onClick={() => setSpinDuration(item.sec)}
                    disabled={isSpinning}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                      spinDuration === item.sec
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Sound toggle */}
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                  soundEnabled
                    ? 'bg-slate-800 hover:bg-slate-750 text-slate-200 border-slate-700'
                    : 'bg-slate-900 text-slate-500 border-slate-800'
                }`}
                title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Âm thanh</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                    <span>Tắt tiếng</span>
                  </>
                )}
              </button>

              {/* Fullscreen for classroom projector/TV */}
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 rounded-xl text-xs font-medium transition-colors cursor-pointer"
                title="Toàn màn hình trình chiếu"
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Thu nhỏ</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Toàn màn hình</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {currentMode === 'race' && (
          <RabbitRace
            students={students}
            onFinishRace={handleRaceFinish}
            onExcludeStudent={handleExcludeWinner}
            onRestoreAll={handleRestoreAll}
          />
        )}

        {currentMode === 'quick' && (
          <QuickPicker
            students={students}
            onSelectStudent={handleQuickSelect}
            onExcludeStudent={handleExcludeWinner}
            onRestoreAll={handleRestoreAll}
          />
        )}

        {currentMode === 'groups' && (
          <GroupMaker students={students} />
        )}

        {currentMode === 'history' && (
          <HistoryLog
            history={history}
            onClearHistory={() => setHistory([])}
          />
        )}
      </main>

      {/* Winner Modal */}
      <WinnerModal
        winner={currentWinner}
        isOpen={winnerModalOpen}
        onClose={() => setWinnerModalOpen(false)}
        onExcludeWinner={handleExcludeWinner}
        onSpinAgain={() => {
          setTimeout(() => {
            const spinBtn = document.querySelector('button[aria-label="Quay vòng quay"]') as HTMLButtonElement | null;
            if (spinBtn) {
              spinBtn.click();
            }
          }, 300);
        }}
      />

      {/* Student Manager Modal */}
      <StudentManagerModal
        isOpen={managerModalOpen}
        onClose={() => setManagerModalOpen(false)}
        students={students}
        onUpdateStudents={setStudents}
      />
    </div>
  );
}
