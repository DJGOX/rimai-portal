import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type BtnVariant = "primary" | "dark" | "ghost" | "outline" | "danger";
const btn: Record<BtnVariant, string> = {
  primary: "bg-teal text-white hover:bg-teal-deep shadow-[0_6px_18px_-8px_rgb(10_158_134/0.8)]",
  dark: "bg-night text-white hover:bg-night-2",
  ghost: "text-ink hover:bg-paper",
  outline: "border border-line bg-white text-ink hover:border-ink/30",
  danger: "text-rose hover:bg-rose-soft",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" | "lg" }) {
  return (
    <button
      {...p}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-all duration-200 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal",
        size === "sm" && "h-9 px-3.5 text-sm",
        size === "md" && "h-11 px-5 text-[15px]",
        size === "lg" && "h-13 px-7 text-base",
        btn[variant],
        className,
      )}
    />
  );
}

export function LinkButton({
  variant = "primary",
  className,
  children,
  ...p
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: BtnVariant }) {
  return (
    <a
      {...p}
      className={cx(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-medium transition-all duration-200 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal",
        btn[variant],
        className,
      )}
    >
      {children}
    </a>
  );
}

export function Card({
  className,
  children,
  tone = "light",
  as: Tag = "section",
}: {
  className?: string;
  children: ReactNode;
  tone?: "light" | "dark";
  as?: "section" | "div" | "article" | "li";
}) {
  return (
    <Tag
      className={cx(
        "rounded-[var(--radius-card)] border p-5 shadow-[var(--shadow-card)] sm:p-6",
        tone === "light" ? "border-line bg-white" : "border-transparent bg-night text-white",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function Badge({ tone = "mute", children }: { tone?: "mute" | "teal" | "amber" | "rose" | "night"; children: ReactNode }) {
  const tones = {
    mute: "bg-paper text-mute",
    teal: "bg-mint/15 text-teal-deep",
    amber: "bg-amber-soft text-amber",
    rose: "bg-rose-soft text-rose",
    night: "bg-night text-white",
  };
  return <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap", tones[tone])}>{children}</span>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {hint && <span className="ml-1 font-normal text-mute">({hint})</span>}
      </span>
      {children}
    </label>
  );
}

const control =
  "w-full rounded-xl border border-line bg-white px-3.5 text-[16px] text-ink placeholder:text-mute/70 transition focus:border-teal focus:outline-none focus:ring-4 focus:ring-mint/20";

export function Input(p: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cx(control, "h-12", p.className)} />;
}
export function Textarea(p: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={cx(control, "min-h-24 py-3", p.className)} />;
}
export function Select(p: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={cx(control, "h-12 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%228%22><path d=%22M1 1l5 5 5-5%22 fill=%22none%22 stroke=%22%235b6475%22 stroke-width=%221.6%22/></svg>')] bg-[right_14px_center] bg-no-repeat pr-10", p.className)} />;
}

export function PageHeader({ title, lead, action }: { title: string; lead?: string; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[28px] leading-tight font-semibold tracking-tight sm:text-4xl">{title}</h1>
        {lead && <p className="mt-2 max-w-2xl text-[15px] text-mute sm:text-base">{lead}</p>}
      </div>
      {action}
    </header>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line px-5 py-10 text-center text-mute">{children}</p>;
}

export function Spinner({ label }: { label: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-label={label}>
      <span className="size-8 animate-spin rounded-full border-[3px] border-mint/30 border-t-teal" />
    </div>
  );
}

export function ProgressRing({ value, size = 132 }: { value: number; size?: number }) {
  const r = (size - 14) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e7eaf0" strokeWidth="10" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="url(#ring)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value / 100)}
        style={{ transition: "stroke-dashoffset 1s cubic-bezier(.2,.7,.2,1)" }}
      />
      <defs>
        <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#19E3C2" />
          <stop offset="1" stopColor="#0A9E86" />
        </linearGradient>
      </defs>
    </svg>
  );
}
