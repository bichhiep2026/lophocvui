export interface Student {
  id: string;
  number: number;
  name: string;
  active: boolean;
  timesCalled: number;
}

export interface HistoryRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentNumber: number;
  timestamp: number;
  mode: 'wheel' | 'quick' | 'race';
}

export type AppMode = 'wheel' | 'race' | 'quick' | 'groups' | 'history';

export interface GroupResult {
  groupNumber: number;
  groupName: string;
  color: string;
  students: Student[];
}
