import React from 'react';
import { HistoryRecord } from '../types';
import { History, Trash2, Award, Clock } from 'lucide-react';

interface HistoryLogProps {
  history: HistoryRecord[];
  onClearHistory: () => void;
}

export const HistoryLog: React.FC<HistoryLogProps> = ({
  history,
  onClearHistory,
}) => {
  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="max-w-3xl mx-auto w-full p-4 sm:p-6 space-y-6">
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <History className="w-4 h-4" />
            <span>Lịch sử quay & gọi tên</span>
          </div>
          <h2 className="text-xl font-bold text-white">Danh sách đã gọi trong tiết</h2>
          <p className="text-xs text-slate-400 mt-1">
            Đã gọi tổng cộng <strong className="text-white">{history.length}</strong> lượt học sinh
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800/50 text-rose-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Xóa lịch sử</span>
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="text-center py-16 bg-slate-800/40 border border-slate-800 rounded-2xl p-6">
          <Clock className="w-8 h-8 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-300">Chưa có lượt gọi nào</h3>
          <p className="text-xs text-slate-500 mt-1">
            Khi bạn quay vòng hoặc rút thăm, tên học sinh được chọn sẽ hiển thị ở đây.
          </p>
        </div>
      ) : (
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl shadow-xl overflow-hidden divide-y divide-slate-800">
          {history.map((record, index) => (
            <div
              key={record.id}
              className="flex items-center justify-between p-4 hover:bg-slate-800/60 transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center text-xs font-mono font-bold text-slate-300">
                  {history.length - index}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">
                      {record.studentName}
                    </span>
                    <span className="text-[11px] font-mono text-amber-300 bg-slate-900 px-2 py-0.5 rounded">
                      Số #{record.studentNumber}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {record.mode === 'wheel'
                      ? 'Vòng quay may mắn'
                      : record.mode === 'race'
                      ? 'Đua thỏ'
                      : 'Rút thăm nhanh'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                <Clock className="w-3.5 h-3.5 text-slate-500" />
                <span>{formatTime(record.timestamp)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
