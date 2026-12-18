import { Student } from '../types';

export const DEFAULT_33_STUDENTS_RAW: string[] = [
  'Nguyễn Tuấn An',
  'Trần Gia Bảo',
  'Lê Hoàng Châu',
  'Phạm Minh Dũng',
  'Đỗ Mai Dung',
  'Hoàng Hải Đăng',
  'Vũ Đức Duy',
  'Bùi Khánh Hà',
  'Phan Gia Hân',
  'Đặng Quang Huy',
  'Ngô Thu Hương',
  'Dương Minh Khang',
  'Đinh Tuấn Kiệt',
  'Lý Thảo Linh',
  'Mai Hoàng Long',
  'Trịnh Bảo Nam',
  'Lưu Phương Nga',
  'Lương Yến Nhi',
  'Hà Trọng Nhân',
  'Tạ Minh Nhật',
  'Trương Hồng Nhung',
  'Đoàn Bảo Phúc',
  'Võ Minh Quân',
  'Quách Như Quỳnh',
  'Thái Minh Sơn',
  'Lâm Anh Tài',
  'Chu Phương Thảo',
  'Phùng Đức Thịnh',
  'Bạch Thùy Trang',
  'Nghiêm Quốc Trung',
  'Tống Cẩm Tú',
  'Kim Nhật Vy',
  'Vũ Thùy Trang',
];

export function getInitialStudents(): Student[] {
  return DEFAULT_33_STUDENTS_RAW.map((name, index) => ({
    id: `student-${index + 1}`,
    number: index + 1,
    name,
    active: true,
    timesCalled: 0,
  }));
}

export function generateNumberedStudents(count: number = 33): Student[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `num-${i + 1}`,
    number: i + 1,
    name: `Số ${i + 1}`,
    active: true,
    timesCalled: 0,
  }));
}
