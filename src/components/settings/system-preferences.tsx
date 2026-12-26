"use client";

import { createContext, useContext, type ReactNode } from "react";
import { systemDefaults, formatSystemDate, type SystemSettingsValues } from "@/lib/system/shared";

const Context = createContext(systemDefaults);
export function SystemPreferencesProvider({ value, children }: { value: SystemSettingsValues; children: ReactNode }) {
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useSystemPreferences() {
  const settings = useContext(Context);
  return { ...settings, formatDate: (date: Date) => formatSystemDate(date, settings.timezone, settings.dateFormat) };
}
