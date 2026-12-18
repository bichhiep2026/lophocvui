import React, { useState, useRef } from 'react';
import { Student } from '../types';
import {
  Users,
  UserPlus,
  Trash2,
  RotateCcw,
  Search,
  CheckSquare,
  Square,
  X,
  FileSpreadsheet,
  Upload,
  Download,
  Copy,
  Check,
  Hash,
  AlertCircle,
  FileCheck,
} from 'lucide-react';
import { getInitialStudents, generateNumberedStudents } from '../data/defaultStudents';
import * as XLSX from 'xlsx';

interface StudentManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  onUpdateStudents: (students: Student[]) => void;
}

export const StudentManagerModal: React.FC<StudentManagerModalProps> = ({
  isOpen,
  onClose,
  students,
  onUpdateStudents,
}) => {
  const [activeTab, setActiveTab] = useState<'list' | 'excel' | 'paste'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [bulkInputText, setBulkInputText] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [excelPreviewStudents, setExcelPreviewStudents] = useState<string[]>([]);
  const [excelFileName, setExcelFileName] = useState<string>('');
  const [notification, setNotification] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const totalCount = students.length;
  const activeCount = students.filter((s) => s.active).length;
  const inactiveCount = totalCount - activeCount;

  const showToast = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  // Search filter
  const filteredStudents = students.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return s.name.toLowerCase().includes(q) || s.number.toString().includes(q);
  });

  const handleToggleStudent = (id: string) => {
    onUpdateStudents(
      students.map((s) => (s.id === id ? { ...s, active: !s.active } : s))
    );
  };

  const handleToggleAll = (activeState: boolean) => {
    onUpdateStudents(students.map((s) => ({ ...s, active: activeState })));
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStudentName.trim()) return;

    const nextNumber =
      students.length > 0
        ? Math.max(...students.map((s) => s.number)) + 1
        : 1;

    const newStudent: Student = {
      id: `student-${Date.now()}`,
      number: nextNumber,
      name: newStudentName.trim(),
      active: true,
      timesCalled: 0,
    };

    onUpdateStudents([...students, newStudent]);
    setNewStudentName('');
    showToast(`Đã thêm học sinh: ${newStudent.name}`);
  };

  const handleNameChange = (id: string, newName: string) => {
    onUpdateStudents(
      students.map((s) => (s.id === id ? { ...s, name: newName } : s))
    );
  };

  const handleDeleteStudent = (id: string) => {
    const remaining = students.filter((s) => s.id !== id);
    const renumbered = remaining.map((s, idx) => ({
      ...s,
      number: idx + 1,
    }));
    onUpdateStudents(renumbered);
  };

  const handleResetDefault33 = () => {
    if (window.confirm('Khôi phục lại danh sách gốc 33 học sinh chuẩn?')) {
      onUpdateStudents(getInitialStudents());
      showToast('Đã khôi phục 33 học sinh mặc định');
    }
  };

  const handleResetNumbersOnly = () => {
    if (window.confirm('Chuyển danh sách thành Số thứ tự từ 1 đến 33?')) {
      onUpdateStudents(generateNumberedStudents(33));
      showToast('Đã chuyển thành danh sách số 1-33');
    }
  };

  const handleCopyList = () => {
    const text = students.map((s) => `${s.number}. ${s.name}`).join('\n');
    navigator.clipboard.writeText(text);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2000);
    showToast('Đã sao chép danh sách học sinh!');
  };

  // ==========================================
  // 📗 XỬ LÝ FILE EXCEL (IMPORT & EXPORT)
  // ==========================================

  // Xuất file Excel (.xlsx) danh sách học sinh
  const handleExportExcel = () => {
    try {
      const data = students.map((s) => ({
        'STT': s.number,
        'Họ và tên': s.name,
        'Trạng thái': s.active ? 'Đang tham gia' : 'Tạm vắng',
        'Số lần được gọi': s.timesCalled,
      }));

      const worksheet = XLSX.utils.json_to_sheet(data);
      worksheet['!cols'] = [
        { wch: 8 },  // STT
        { wch: 30 }, // Họ và tên
        { wch: 18 }, // Trạng thái
        { wch: 18 }, // Số lần được gọi
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Danh sách học sinh');
      XLSX.writeFile(workbook, 'Danh_sach_hoc_sinh_lop_hoc.xlsx');
      showToast('Đã tải xuống file Excel thành công!');
    } catch (err) {
      console.error(err);
      showToast('Có lỗi khi tạo file Excel!');
    }
  };

  // Tải file mẫu Excel (.xlsx) chuẩn
  const handleDownloadTemplate = () => {
    try {
      const templateData = [
        { 'STT': 1, 'Họ và tên': 'Nguyễn Tuấn An', 'Ghi chú': 'Học sinh' },
        { 'STT': 2, 'Họ và tên': 'Trần Gia Bảo', 'Ghi chú': 'Học sinh' },
        { 'STT': 3, 'Họ và tên': 'Lê Ngọc Châu', 'Ghi chú': 'Học sinh' },
        { 'STT': 4, 'Họ và tên': 'Phạm Minh Dũng', 'Ghi chú': 'Học sinh' },
        { 'STT': 5, 'Họ và tên': 'Đỗ Mai Dung', 'Ghi chú': 'Học sinh' },
      ];

      const worksheet = XLSX.utils.json_to_sheet(templateData);
      worksheet['!cols'] = [{ wch: 8 }, { wch: 28 }, { wch: 15 }];
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Mau_nhap_lieu');
      XLSX.writeFile(workbook, 'Mau_danh_sach_hoc_sinh.xlsx');
      showToast('Đã tải xuống file mẫu Excel!');
    } catch (err) {
      console.error(err);
      showToast('Có lỗi khi tạo file mẫu!');
    }
  };

  // Đọc file Excel từ máy tính người dùng
  const parseExcelFile = (file: File) => {
    setExcelFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as unknown[][];

        if (!rows || rows.length === 0) {
          alert('File Excel không có dữ liệu!');
          return;
        }

        // Tự động tìm cột Họ và Tên
        let nameColIndex = 0;
        let startRowIndex = 0;
        let foundHeader = false;

        for (let r = 0; r < Math.min(rows.length, 6); r++) {
          const row = rows[r];
          if (Array.isArray(row)) {
            for (let c = 0; c < row.length; c++) {
              const cellVal = String(row[c] || '').toLowerCase().trim();
              if (
                cellVal.includes('họ và tên') ||
                cellVal.includes('họ tên') ||
                cellVal.includes('tên học sinh') ||
                cellVal.includes('họ tên học sinh') ||
                cellVal.includes('name') ||
                cellVal === 'tên'
              ) {
                nameColIndex = c;
                startRowIndex = r + 1;
                foundHeader = true;
                break;
              }
            }
            if (foundHeader) break;
          }
        }

        // Nếu không có hàng tiêu đề rõ ràng, kiểm tra cột 1 nếu cột 0 là số thứ tự
        if (!foundHeader && rows.length > 0) {
          const firstRow = rows[0];
          if (Array.isArray(firstRow) && firstRow.length > 1) {
            const firstCell = String(firstRow[0] || '').toLowerCase();
            if (firstCell.includes('stt') || firstCell.includes('số') || !isNaN(Number(firstCell))) {
              nameColIndex = 1;
              if (firstCell.includes('stt') || firstCell.includes('số')) {
                startRowIndex = 1;
              }
            }
          }
        }

        const extractedNames: string[] = [];
        for (let r = startRowIndex; r < rows.length; r++) {
          const row = rows[r];
          if (!Array.isArray(row)) continue;
          const cell = row[nameColIndex];
          if (cell !== undefined && cell !== null) {
            let name = String(cell).trim();
            // Lọc bỏ số thứ tự ở đầu tên nếu có (ví dụ: "1. Nguyễn Văn A" -> "Nguyễn Văn A")
            name = name.replace(/^\d+[\.\-\:\)\s]+/, '').trim();
            const lower = name.toLowerCase();
            if (
              name.length >= 2 &&
              !lower.includes('họ và tên') &&
              !lower.includes('họ tên') &&
              !lower.includes('stt')
            ) {
              extractedNames.push(name);
            }
          }
        }

        if (extractedNames.length === 0) {
          alert('Không tìm thấy cột Họ và tên học sinh trong file. Vui lòng kiểm tra lại cấu trúc file Excel!');
          return;
        }

        setExcelPreviewStudents(extractedNames);
        setActiveTab('excel');
      } catch (err) {
        console.error(err);
        alert('Không thể đọc file Excel. Vui lòng chọn file .xlsx hoặc .xls hợp lệ!');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      parseExcelFile(file);
    }
    e.target.value = '';
  };

  // Xác nhận nhập danh sách từ Excel
  const handleConfirmExcelImport = (replace: boolean) => {
    if (excelPreviewStudents.length === 0) return;

    if (replace) {
      const newStudents: Student[] = excelPreviewStudents.map((name, idx) => ({
        id: `student-${Date.now()}-${idx}`,
        number: idx + 1,
        name,
        active: true,
        timesCalled: 0,
      }));
      onUpdateStudents(newStudents);
      showToast(`Đã thay thế toàn bộ bằng ${newStudents.length} học sinh từ Excel!`);
    } else {
      const currentMaxNum = students.length > 0 ? Math.max(...students.map((s) => s.number)) : 0;
      const appendedStudents: Student[] = excelPreviewStudents.map((name, idx) => ({
        id: `student-${Date.now()}-${idx}`,
        number: currentMaxNum + idx + 1,
        name,
        active: true,
        timesCalled: 0,
      }));
      onUpdateStudents([...students, ...appendedStudents]);
      showToast(`Đã thêm ${appendedStudents.length} học sinh mới từ Excel!`);
    }

    setExcelPreviewStudents([]);
    setExcelFileName('');
    setActiveTab('list');
  };

  // ==========================================
  // 📋 XỬ LÝ DÁN DANH SÁCH (BULK IMPORT)
  // ==========================================
  const handleApplyBulkImport = () => {
    if (!bulkInputText.trim()) return;

    const lines = bulkInputText
      .split(/[\n,;]+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (lines.length === 0) return;

    const parsedStudents: Student[] = lines.map((line, index) => {
      const cleanedName = line.replace(/^\d+[\.\-\:\)\s]+/, '').trim() || line;
      return {
        id: `student-${Date.now()}-${index}`,
        number: index + 1,
        name: cleanedName,
        active: true,
        timesCalled: 0,
      };
    });

    onUpdateStudents(parsedStudents);
    setBulkInputText('');
    setActiveTab('list');
    showToast(`Đã áp dụng danh sách gồm ${parsedStudents.length} học sinh!`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative flex flex-col w-full max-w-3xl max-h-[92vh] bg-[#0c1322] border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden">
        {/* Hidden File Input for Excel */}
        <input
          type="file"
          ref={fileInputRef}
          accept=".xlsx,.xls,.csv"
          onChange={handleFileInputChange}
          className="hidden"
        />

        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-800 bg-[#0d1627]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">
                Quản lý danh sách học sinh
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Tổng: <strong className="text-white">{totalCount}</strong> em</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400">Đang quay: <strong>{activeCount}</strong></span>
                <span aria-hidden="true">·</span>
                <span className="text-rose-400">Tạm vắng: <strong>{inactiveCount}</strong></span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Đóng cửa sổ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toast notice inside modal */}
        {notification && (
          <div className="bg-emerald-950/90 border-b border-emerald-500/40 text-emerald-300 text-xs py-2 px-6 flex items-center gap-2 animate-fadeIn">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span>{notification}</span>
          </div>
        )}

        {/* Control & Tab Deck exactly matching the reference image */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-[#090f1d] space-y-3.5">
          {/* Subtext matching user screenshot */}
          <p className="text-xs text-slate-400 font-medium">
            Nhập từ file Excel (.xlsx), dán danh sách hoặc thêm từng em dễ dàng
          </p>

          {/* ======================================================== */}
          {/* 🌟 HÀNG 1: TABS + NÚT TẢI FILE EXCEL (CHUẨN THEO ẢNH) 🌟 */}
          {/* ======================================================== */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Segmented Control Bar */}
            <div className="bg-[#121c30] border border-slate-700/80 rounded-2xl p-1 inline-flex items-center gap-1 shadow-inner">
              {/* Tab 1: Danh sách (N) - Orange when active */}
              <button
                type="button"
                onClick={() => setActiveTab('list')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === 'list'
                    ? 'bg-[#ff6600] text-white shadow-md shadow-orange-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Danh sách ({students.length})
              </button>

              {/* Tab 2: Nhập từ Excel - Green icon & text */}
              <button
                type="button"
                onClick={() => setActiveTab('excel')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'excel'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                    : 'text-emerald-400 hover:text-emerald-300'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Nhập từ Excel</span>
              </button>

              {/* Tab 3: Dán danh sách */}
              <button
                type="button"
                onClick={() => setActiveTab('paste')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === 'paste'
                    ? 'bg-[#ff6600] text-white shadow-md shadow-orange-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Dán danh sách
              </button>
            </div>

            {/* Nút: 📗 Tải File Excel (Green Pill Button matching screenshot) */}
            <button
              type="button"
              onClick={handleExportExcel}
              className="bg-[#00b377] hover:bg-[#009e69] text-white font-extrabold px-4 sm:px-5 py-2.5 rounded-2xl flex items-center gap-2 text-xs sm:text-sm shadow-lg shadow-emerald-600/25 transition-transform active:scale-95 cursor-pointer shrink-0"
              title="Xuất danh sách học sinh ra file Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-4 h-4 fill-white/20" />
              <span>Tải File Excel</span>
            </button>
          </div>

          {/* ======================================================== */}
          {/* 🌟 HÀNG 2: THÊM HỌC SINH + NÚT EXCEL + TÌM KIẾM (THEO ẢNH) 🌟 */}
          {/* ======================================================== */}
          {activeTab === 'list' && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
              {/* Form thêm học sinh đơn lẻ + nút Excel nhanh */}
              <form onSubmit={handleAddStudent} className="flex items-center gap-2 flex-1">
                <input
                  type="text"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="Thêm học sinh (ví dụ: Nguyễn Văn A)..."
                  className="flex-1 px-3.5 py-2 bg-[#121c30] border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500"
                />

                {/* Nút 👤+ Thêm (Orange button) */}
                <button
                  type="submit"
                  disabled={!newStudentName.trim()}
                  className="bg-[#ff6600] hover:bg-[#ea580c] disabled:opacity-50 text-white font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm shrink-0 shadow-md shadow-orange-500/25 transition-transform active:scale-95 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Thêm</span>
                </button>

                {/* Nút 📗 Excel nhanh (Green button to pick file directly) */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-[#00b377] hover:bg-[#009e69] text-white font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm shrink-0 shadow-md shadow-emerald-600/20 transition-transform active:scale-95 cursor-pointer"
                  title="Chọn file Excel (.xlsx) để nhập học sinh ngay"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Excel</span>
                </button>
              </form>

              {/* Ô tìm kiếm học sinh */}
              <div className="relative sm:w-64 shrink-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm học sinh theo tên..."
                  className="w-full pl-9 pr-3.5 py-2 bg-[#121c30] border border-slate-700/80 rounded-xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* 📑 NỘI DUNG CHÍNH THEO TAB CHỌN 📑 */}
        {/* ======================================================== */}

        {/* --- TAB 1: DANH SÁCH HỌC SINH --- */}
        {activeTab === 'list' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Quick check actions & presets toolbar */}
            <div className="px-5 py-2.5 bg-[#090f1d]/60 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleAll(true)}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 rounded-lg font-medium transition-colors cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Chọn tất cả</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleAll(false)}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 rounded-lg font-medium transition-colors cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5 text-slate-400" />
                  <span>Bỏ chọn hết</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyList}
                  className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 rounded-lg font-medium transition-colors cursor-pointer"
                  title="Sao chép danh sách vào clipboard"
                >
                  {copiedNotice ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedNotice ? 'Đã chép!' : 'Sao chép'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetDefault33}
                  className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 rounded-lg font-medium transition-colors cursor-pointer"
                  title="Khôi phục danh sách chuẩn 33 bạn"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Mặc định 33</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetNumbersOnly}
                  className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 rounded-lg font-medium transition-colors cursor-pointer"
                  title="Chỉ dùng danh sách số 1-33"
                >
                  <Hash className="w-3.5 h-3.5 text-amber-400" />
                  <span>Số 1-33</span>
                </button>
              </div>
            </div>

            {/* List items */}
            <div className="flex-1 overflow-y-auto p-4 space-y-1 divide-y divide-slate-800/60 max-h-[360px]">
              {filteredStudents.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-sm">
                  Không tìm thấy học sinh nào phù hợp.
                </div>
              ) : (
                filteredStudents.map((student) => (
                  <div
                    key={student.id}
                    className={`flex items-center justify-between gap-3 pt-2 pb-1.5 px-3 rounded-xl transition-colors ${
                      student.active
                        ? 'hover:bg-slate-800/50'
                        : 'bg-slate-950/40 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      {/* Checkbox */}
                      <button
                        type="button"
                        onClick={() => handleToggleStudent(student.id)}
                        className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
                        title={student.active ? 'Đang tham gia (Bấm để tạm vắng)' : 'Tạm vắng (Bấm để tham gia)'}
                      >
                        {student.active ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-600" />
                        )}
                      </button>

                      {/* Number badge */}
                      <span className="w-7 text-center font-mono text-xs font-bold text-amber-300 bg-slate-900 border border-slate-800 py-0.5 rounded-lg">
                        {student.number}
                      </span>

                      {/* Name editor */}
                      <input
                        type="text"
                        value={student.name}
                        onChange={(e) => handleNameChange(student.id, e.target.value)}
                        className="flex-1 bg-transparent border-b border-transparent hover:border-slate-700 focus:border-indigo-500 focus:bg-slate-800/80 px-2 py-0.5 rounded text-sm text-white focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      {student.timesCalled > 0 && (
                        <span className="text-[11px] text-amber-300 bg-amber-950/40 border border-amber-800/40 px-2 py-0.5 rounded-full font-medium">
                          Gọi {student.timesCalled} lần
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteStudent(student.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 rounded transition-colors cursor-pointer"
                        title="Xóa học sinh này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* --- TAB 2: NHẬP TỪ EXCEL --- */}
        {activeTab === 'excel' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {/* Excel Upload Area */}
            {excelPreviewStudents.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-emerald-500/40 bg-[#0e1728] rounded-3xl text-center space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <FileSpreadsheet className="w-8 h-8" />
                </div>

                <div>
                  <h3 className="text-base font-bold text-white mb-1">
                    Chọn file Excel danh sách lớp học
                  </h3>
                  <p className="text-xs text-slate-400 max-w-md">
                    Hỗ trợ file định dạng <strong className="text-emerald-400">.xlsx</strong>, <strong className="text-emerald-400">.xls</strong> hoặc <strong className="text-emerald-400">.csv</strong>. Hệ thống tự động nhận diện cột Họ và tên học sinh.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-lg shadow-emerald-600/30 transition-transform active:scale-95 cursor-pointer flex items-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Tải file Excel lên</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-300 hover:text-white font-semibold text-xs sm:text-sm rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4 text-emerald-400" />
                    <span>Tải file mẫu Excel</span>
                  </button>
                </div>

                <div className="pt-2 text-[11px] text-slate-500 flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Mẹo: File Excel chỉ cần có 1 cột chứa Họ và tên học sinh (có hoặc không có số thứ tự đều được).</span>
                </div>
              </div>
            ) : (
              /* Preview extracted students before applying */
              <div className="space-y-4 animate-scaleUp">
                <div className="flex items-center justify-between p-3.5 bg-emerald-950/60 border border-emerald-500/40 rounded-2xl">
                  <div className="flex items-center gap-2.5">
                    <FileCheck className="w-5 h-5 text-emerald-400" />
                    <div>
                      <div className="text-xs font-bold text-white">
                        File: {excelFileName || 'Danh_sach_hoc_sinh.xlsx'}
                      </div>
                      <div className="text-[11px] text-emerald-300">
                        Đã tìm thấy <strong className="text-white font-black">{excelPreviewStudents.length}</strong> học sinh trong file.
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setExcelPreviewStudents([])}
                    className="text-xs text-slate-400 hover:text-white px-2 py-1"
                  >
                    Chọn file khác
                  </button>
                </div>

                {/* Preview list */}
                <div className="max-h-48 overflow-y-auto bg-slate-950/80 border border-slate-800 rounded-2xl p-3 divide-y divide-slate-800/80 text-xs">
                  {excelPreviewStudents.map((name, i) => (
                    <div key={i} className="py-1 px-2 flex items-center gap-3">
                      <span className="text-slate-500 font-mono w-6">#{i + 1}</span>
                      <span className="text-white font-medium">{name}</span>
                    </div>
                  ))}
                </div>

                {/* Apply options */}
                <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleConfirmExcelImport(false)}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Thêm vào danh sách hiện tại (+{excelPreviewStudents.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => handleConfirmExcelImport(true)}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-lg shadow-emerald-600/30 transition-transform active:scale-95 cursor-pointer"
                  >
                    Thay thế toàn bộ ({excelPreviewStudents.length} em)
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* --- TAB 3: DÁN DANH SÁCH --- */}
        {activeTab === 'paste' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-amber-300 mb-1.5">
                Dán danh sách học sinh (mỗi bạn 1 dòng, hoặc ngăn cách bằng dấu phẩy):
              </label>
              <textarea
                rows={7}
                value={bulkInputText}
                onChange={(e) => setBulkInputText(e.target.value)}
                placeholder="Ví dụ:&#10;1. Nguyễn Tuấn An&#10;2. Trần Gia Bảo&#10;Lê Ngọc Châu&#10;Phạm Minh Dũng"
                className="w-full p-3 bg-slate-950 border border-slate-700/80 rounded-2xl text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-orange-500 font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Hệ thống tự động loại bỏ số thứ tự ở đầu dòng nếu có.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setBulkInputText('');
                  setActiveTab('list');
                }}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-300 rounded-xl text-xs font-medium cursor-pointer"
              >
                Hủy
              </button>

              <button
                type="button"
                onClick={handleApplyBulkImport}
                disabled={!bulkInputText.trim()}
                className="px-6 py-2.5 bg-[#ff6600] hover:bg-[#ea580c] disabled:opacity-50 text-white font-bold text-xs sm:text-sm rounded-xl shadow-lg shadow-orange-500/25 transition-transform active:scale-95 cursor-pointer"
              >
                Áp dụng danh sách
              </button>
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-800 bg-[#0d1627]">
          <span className="text-xs text-slate-400">
            Mẹo: Bỏ chọn ô vuông để đánh dấu bạn vắng mặt trong buổi học.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md transition-colors cursor-pointer"
          >
            Lưu & Quay lại
          </button>
        </div>
      </div>
    </div>
  );
};
