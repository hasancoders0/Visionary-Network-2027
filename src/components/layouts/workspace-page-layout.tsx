import type { ReactNode } from "react";

type WorkspacePageLayoutProps = {
  icon: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  headerAction?: ReactNode;
  leftPanel: ReactNode;
  rightPanel?: ReactNode;
  className?: string;
  leftPanelClassName?: string;
  rightPanelClassName?: string;
  panelPaddingClassName?: string;
  rightPanelLabel?: string;
  rightPanelBreakpoint?: "lg" | "xl";
};

export function WorkspacePageLayout({ icon, title, description, headerAction, leftPanel, rightPanel, className = "", leftPanelClassName = "", rightPanelClassName = "", panelPaddingClassName = "p-5 sm:p-6", rightPanelLabel = "Page details", rightPanelBreakpoint = "lg" }: WorkspacePageLayoutProps) {
  const rightPanelGrid = rightPanelBreakpoint === "xl" ? "xl:grid-cols-[minmax(0,3fr)_minmax(300px,1fr)]" : "lg:grid-cols-[minmax(0,3fr)_minmax(320px,1fr)]";
  const rightPanelBorder = rightPanelBreakpoint === "xl" ? "border-t border-slate-200 xl:border-l xl:border-t-0" : "border-t border-slate-200 lg:border-l lg:border-t-0";
  return <section className={`w-full overflow-hidden rounded-md border border-border bg-white shadow-sm ${className}`}>
    <header className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary">{icon}</span>
        <div className="min-w-0"><h1 className="break-words font-heading text-xl font-extrabold text-slate-950">{title}</h1>{description && <div className="mt-1 text-sm leading-5 text-slate-500">{description}</div>}</div>
      </div>
      {headerAction && <div className="shrink-0">{headerAction}</div>}
    </header>
    <div className={`${rightPanel ? `grid ${rightPanelGrid}` : ""} border-t border-slate-200`}>
      <div className={`min-w-0 ${panelPaddingClassName} ${leftPanelClassName}`}>{leftPanel}</div>
      {rightPanel && <aside aria-label={rightPanelLabel} className={`min-w-0 ${rightPanelBorder} ${panelPaddingClassName} ${rightPanelClassName}`}>{rightPanel}</aside>}
    </div>
  </section>;
}
