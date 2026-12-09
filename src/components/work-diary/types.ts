export type WorkDiaryScreenshot = {
  time: string;
  capturedAt?: string;
  note: string;
  imageUrl?: string;
};

export type WorkDiaryEntry = {
  date: string;
  employeeId?: string;
  employeeName?: string;
  workedMinutes: number;
  manualMinutes?: number;
  screenshots: WorkDiaryScreenshot[];
  notes?: string[];
};

export type WorkDiaryMemberSummary = {
  userId: string;
  name: string;
  todaySeconds: number;
  thisWeekSeconds: number;
  lastWeekSeconds: number;
  totalWorkSeconds: number;
};
export type ProjectWorkDiarySummary = {
  todaySeconds: number;
  thisWeekSeconds: number;
  lastWeekSeconds: number;
  totalWorkSeconds: number;
};
