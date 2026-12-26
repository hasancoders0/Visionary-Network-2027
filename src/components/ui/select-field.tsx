import { forwardRef, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";

export const SelectField = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function SelectField({ style, multiple, size, children, className, ...props }, ref) {
    if (multiple || (size !== undefined && size > 1)) {
      return <select ref={ref} multiple={multiple} size={size} style={style} className={className} {...props}>{children}</select>;
    }
    const classes = (className ?? "").split(/\s+/);
    const hasTopMargin = classes.includes("mt-2");
    return <span className={`relative block min-w-0 ${hasTopMargin ? "mt-2" : ""}`}>
      <select ref={ref} {...props} size={size} className={["block", ...classes.filter(item => item !== "mt-2")].join(" ")} style={{ ...style, appearance: "none", backgroundImage: "none", paddingRight: "2.75rem" }}>{children}</select>
      <ChevronDown aria-hidden="true" size={17} strokeWidth={1.8}
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500"/>
    </span>;
  },
);
