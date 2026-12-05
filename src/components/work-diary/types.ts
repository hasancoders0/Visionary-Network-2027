export type WorkDiaryScreenshot = {
  time: string;
  capturedAt?: string;
  activityPercent: number;
  note: string;
  imageUrl?: string;
};

export type WorkDiaryHourlyActivity = {
  hour: string;
  keyboardPercent: number;
  mousePercent: number;
};

export type WorkDiaryEntry = {
  date: string;
  employeeId?: string;
  employeeName?: string;
  workedMinutes: number;
  manualMinutes?: number;
  activeMinutes: number;
  focusPercent: number;
  screenshots: WorkDiaryScreenshot[];
  hourlyActivity?: WorkDiaryHourlyActivity[];
  notes?: string[];
};
