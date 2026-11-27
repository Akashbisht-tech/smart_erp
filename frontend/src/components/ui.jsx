/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Icon from "./Icon";

/* ---------- layout ---------- */
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}

export function Card({ title, subtitle, action, children, flush, className = "" }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <div className="card-head">
          <div>
            {title && <h2>{title}</h2>}
            {subtitle && <p>{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={`card-body ${flush ? "flush" : ""}`}>{children}</div>
    </section>
  );
}

/* ---------- buttons ---------- */
export function Button({ variant = "primary", size, icon, loading, children, className = "", ...rest }) {
  return (
    <button
      className={`btn btn-${variant} ${size === "sm" ? "btn-sm" : ""} ${className}`}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading ? <span className="spin" /> : icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

/* ---------- form fields ---------- */
export function Field({ label, hint, children, className = "", htmlFor }) {
  return (
    <div className={`field ${className}`}>
      {label && <label htmlFor={htmlFor}>{label}</label>}
      {children}
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

export function Input({ className = "", ...rest }) {
  return <input className={`input ${className}`} {...rest} />;
}

export function Select({ options = [], placeholder, className = "", ...rest }) {
  return (
    <select className={`select ${className}`} {...rest}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) =>
        typeof o === "string" ? (
          <option key={o} value={o}>{o}</option>
        ) : (
          <option key={o.value} value={o.value}>{o.label}</option>
        )
      )}
    </select>
  );
}

export function Textarea({ className = "", ...rest }) {
  return <textarea className={`textarea ${className}`} {...rest} />;
}

export function SearchBox({ value, onChange, placeholder = "Search…" }) {
  return (
    <div className="search">
      <Icon name="search" />
      <input className="input" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

/* ---------- status ---------- */
const STATUS_ICON = { good: "checkCircle", warning: "alert", critical: "alertCircle", accent: "info" };

export function Badge({ tone, icon, children }) {
  const ic = icon === false ? null : icon || STATUS_ICON[tone];
  return (
    <span className={`badge ${tone || ""}`}>
      {ic && <Icon name={ic} />}
      {children}
    </span>
  );
}

/** ≥75 good · ≥60 warning · else critical  (attendance rules) */
export function attendanceTone(pct) {
  if (pct >= 75) return "good";
  if (pct >= 60) return "warning";
  return "critical";
}
/** ≥75 good · ≥50 warning · else critical  (marks rules, matches backend) */
export function marksTone(pct) {
  if (pct >= 75) return "good";
  if (pct >= 50) return "warning";
  return "critical";
}
export const TONE_LABEL = { good: "Good", warning: "Watch", critical: "Low" };

export function StatTile({ label, value, sub, icon, tone }) {
  return (
    <div className="card stat">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {icon && (
          <span className="stat-icon" style={tone ? { background: `var(--${tone}-soft)`, color: `var(--${tone}-ink)` } : undefined}>
            <Icon name={icon} />
          </span>
        )}
      </div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

/** Single-series meter list. items: [{ name, sub, pct, tone, valueLabel }] */
export function MeterList({ items, threshold, legend = true }) {
  return (
    <>
      <div className="meter-list" role="list">
        {items.map((it) => {
          const pct = Math.max(0, Math.min(100, it.pct || 0));
          return (
            <div className="meter-row" role="listitem" key={it.name} title={`${it.name}: ${it.valueLabel ?? pct.toFixed(1) + "%"}`}>
              <div className="meter-name">
                {it.name}
                {it.sub && <small>{it.sub}</small>}
              </div>
              <div className="meter-track" aria-hidden="true">
                <div className={`meter-fill ${it.tone || "accent"}`} style={{ width: `${pct}%` }} />
                {threshold != null && <div className="meter-mark" style={{ left: `${threshold}%` }} />}
              </div>
              <div className="meter-value">{it.valueLabel ?? `${pct.toFixed(1)}%`}</div>
            </div>
          );
        })}
      </div>
      {legend && threshold != null && (
        <div className="meter-legend">
          <span>│ marker = {threshold}% requirement</span>
          <Badge tone="good">{TONE_LABEL.good}</Badge>
          <Badge tone="warning">{TONE_LABEL.warning}</Badge>
          <Badge tone="critical">{TONE_LABEL.critical}</Badge>
        </div>
      )}
    </>
  );
}

/* ---------- feedback ---------- */
export function Loader({ label = "Loading…" }) {
  return (
    <div className="loader" role="status">
      <div className="spin" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function Empty({ icon = "info", title, children, action }) {
  return (
    <div className="empty">
      <div className="empty-icon"><Icon name={icon} /></div>
      {title && <h3>{title}</h3>}
      {children && <p>{children}</p>}
      {action && <div style={{ marginTop: 14 }}>{action}</div>}
    </div>
  );
}

export function Alert({ tone = "info", children }) {
  const icon = { critical: "alertCircle", warning: "alert", good: "checkCircle", info: "info" }[tone];
  return (
    <div className={`alert ${tone}`} role={tone === "critical" ? "alert" : "status"}>
      <Icon name={icon} />
      <div>{children}</div>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="card">
      <Empty icon="alertCircle" title="Couldn't load this page" action={onRetry && <Button variant="secondary" icon="refresh" onClick={onRetry}>Try again</Button>}>
        {error?.message || "Something went wrong."}
      </Empty>
    </div>
  );
}

/* ---------- modal ---------- */
export function Modal({ title, onClose, children, size }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${size || ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

/* ---------- toasts ---------- */
const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, tone = "good") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone}`}>
            <Icon name={t.tone === "good" ? "checkCircle" : t.tone === "critical" ? "alertCircle" : "info"} />
            <div>{t.message}</div>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

/* ---------- formatting ---------- */
export const fmtDate = (d, opts = { day: "numeric", month: "short", year: "numeric" }) =>
  d ? new Date(d).toLocaleDateString(undefined, opts) : "—";
export const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—";
export const pct = (n) => `${Number(n || 0).toFixed(1)}%`;
export function timeAgo(d) {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return fmtDate(d);
}
export const initials = (name = "") =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
export const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
export const clean = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== "" && v !== undefined && v !== null));
