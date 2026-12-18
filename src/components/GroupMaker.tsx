import React, { useState } from 'react';
import { Student, GroupResult } from '../types';
import { Users, Shuffle, Copy, Check, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

interface GroupMakerProps {
  students: Student[];
}

const GROUP_COLORS = [
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#F97316', // Orange
  '#6366F1', // Indigo
];

export const GroupMaker: React.FC<GroupMakerProps> = ({ students }) => {
  const activeStudents = students.filter((s) => s.active);
  const [numGroups, setNumGroups] = useState<number>(4);
  const [groups, setGroups] = useState<GroupResult[]>([]);
  const [copied, setCopied] = useState(false);

  const generateGroups = () => {
    if (activeStudents.length === 0) return;

    // Shuffle active students
    const shuffled = [...activeStudents].sort(() => Math.random() - 0.5);

    const result: GroupResult[] = Array.from({ length: numGroups }, (_, i) => ({
      groupNumber: i + 1,
      groupName: `Nhóm ${i + 1}`,
      color: GROUP_COLORS[i % GROUP_COLORS.length],
      students: [],
    }));

    // Round-robin distribution
    shuffled.forEach((student, index) => {
      const groupIndex = index % numGroups;
      result[groupIndex].students.push(student);
    });

    setGroups(result);

    try {
      confetti({
        particleCount: 40,
        spread: 50,
        origin: { y: 0.7 },
      });
    } catch {
      // Fallback
    }
  };

  const handleCopyGroups = () => {
    if (groups.length === 0) return;
    const text = groups
      .map(
        (g) =>
          `📌 ${g.groupName} (${g.students.length} học sinh):\n` +
          g.students.map((s, idx) => `  ${idx + 1}. [Số ${s.number}] ${s.name}`).join('\n')
      )
      .join('\n\n');

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto w-full p-4 sm:p-6 space-y-6">
      {/* Controls Bar */}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <Users className="w-4 h-4" />
            <span>Chia nhóm lớp học</span>
          </div>
          <h2 className="text-xl font-bold text-white">Chia nhóm ngẫu nhiên</h2>
          <p className="text-xs text-slate-400 mt-1">
            Chia {activeStudents.length} học sinh đang tham gia thành các nhóm công bằng
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-700">
            <label htmlFor="groupCount" className="text-xs text-slate-300 font-medium">
              Số nhóm:
            </label>
            <select
              id="groupCount"
              value={numGroups}
              onChange={(e) => setNumGroups(Number(e.target.value))}
              className="bg-slate-800 text-white text-xs font-bold rounded px-2 py-1 border border-slate-600 focus:outline-none focus:border-indigo-500"
            >
              {[2, 3, 4, 5, 6, 7, 8].map((num) => (
                <option key={num} value={num}>
                  {num} nhóm
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={generateGroups}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            <span>Chia nhóm ngay</span>
          </button>

          {groups.length > 0 && (
            <button
              type="button"
              onClick={handleCopyGroups}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-700 hover:bg-slate-600 border border-slate-600 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Đã sao chép!' : 'Sao chép kết quả'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Groups Display Grid */}
      {groups.length === 0 ? (
        <div className="text-center py-16 bg-slate-800/40 border border-slate-800 rounded-2xl p-6">
          <Sparkles className="w-8 h-8 text-indigo-400/60 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">Chưa tạo danh sách nhóm</h3>
          <p className="text-xs text-slate-500 mt-1">
            Chọn số lượng nhóm mong muốn rồi bấm "Chia nhóm ngay" để tạo danh sách phân chia ngẫu nhiên.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {groups.map((group) => (
            <div
              key={group.groupNumber}
              className="bg-slate-800/90 border border-slate-700/80 rounded-2xl overflow-hidden shadow-lg flex flex-col"
            >
              {/* Group Header */}
              <div
                className="px-4 py-3 flex items-center justify-between text-white font-bold text-sm border-b border-slate-700/50"
                style={{ backgroundColor: `${group.color}22`, borderLeft: `4px solid ${group.color}` }}
              >
                <div className="flex items-center gap-2">
                  <div
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: group.color }}
                  />
                  <span>{group.groupName}</span>
                </div>
                <span className="text-xs font-medium text-slate-300">
                  {group.students.length} bạn
                </span>
              </div>

              {/* Members List */}
              <div className="p-3 space-y-1.5 flex-1 overflow-y-auto max-h-72 divide-y divide-slate-800/60">
                {group.students.map((student, idx) => (
                  <div
                    key={student.id}
                    className="pt-1.5 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-slate-400 font-mono text-[11px] w-4">
                        {idx + 1}.
                      </span>
                      <span className="font-medium text-slate-200 truncate">
                        {student.name}
                      </span>
                    </div>
                    <span className="text-[10px] bg-slate-900 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                      #{student.number}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
