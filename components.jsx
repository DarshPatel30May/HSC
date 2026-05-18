// components.jsx — UI primitives, subject cards (4 variants), hero widgets, modals
// Depends on: state.jsx (window-globals)

const { useState, useEffect, useRef, useMemo } = React;

// ── tiny icons (no slop — minimal monoline glyphs) ──
const Icon = ({ name, size = 14, stroke = 1.6 }) => {
  const paths = {
    plus: <path d="M8 3v10M3 8h10" />,
    check: <path d="M3 8.5l3.5 3.5L13 5" />,
    x: <path d="M4 4l8 8M12 4l-8 8" />,
    search: <><circle cx="7" cy="7" r="4" /><path d="M10 10l3 3" /></>,
    settings: <><circle cx="8" cy="8" r="2.5" /><path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.5 1.5M11.5 11.5L13 13M3 13l1.5-1.5M11.5 4.5L13 3" /></>,
    sparkle: <path d="M8 2l1.4 4.6L14 8l-4.6 1.4L8 14l-1.4-4.6L2 8l4.6-1.4z" />,
    flame: <path d="M8 2c1 2.5 3.5 3 3.5 6.5C11.5 11 10 13 8 13s-3.5-2-3.5-4.5C4.5 6 6 5 6 3c1 1 2-.5 2-1z" />,
    target: <><circle cx="8" cy="8" r="6" /><circle cx="8" cy="8" r="3" /><circle cx="8" cy="8" r="0.8" fill="currentColor" /></>,
    book: <path d="M3 3v10c2-1 4-1 5 0v-9c-1-1-3-1-5-1zM13 3v10c-2-1-4-1-5 0v-9c1-1 3-1 5-1z" />,
    grid: <><rect x="2" y="2" width="5" height="5" rx="1" /><rect x="9" y="2" width="5" height="5" rx="1" /><rect x="2" y="9" width="5" height="5" rx="1" /><rect x="9" y="9" width="5" height="5" rx="1" /></>,
    list: <><path d="M5 4h9M5 8h9M5 12h9" /><circle cx="2.5" cy="4" r="0.6" fill="currentColor" /><circle cx="2.5" cy="8" r="0.6" fill="currentColor" /><circle cx="2.5" cy="12" r="0.6" fill="currentColor" /></>,
    calendar: <><rect x="2" y="3" width="12" height="11" rx="1" /><path d="M2 6h12M5 1v3M11 1v3" /></>,
    chart: <path d="M2 13V3M2 13h11M5 11V8M8 11V5M11 11V7" />,
    arrow: <path d="M3 8h10M9 4l4 4-4 4" />,
    archive: <><rect x="2" y="2" width="12" height="3" rx="0.5" /><path d="M3 5v8h10V5M6 8h4" /></>,
    drag: <><circle cx="6" cy="4" r="0.9" fill="currentColor" stroke="none" /><circle cx="10" cy="4" r="0.9" fill="currentColor" stroke="none" /><circle cx="6" cy="8" r="0.9" fill="currentColor" stroke="none" /><circle cx="10" cy="8" r="0.9" fill="currentColor" stroke="none" /><circle cx="6" cy="12" r="0.9" fill="currentColor" stroke="none" /><circle cx="10" cy="12" r="0.9" fill="currentColor" stroke="none" /></>,
    edit: <path d="M3 13l1-3.5L10 3l3 3-6.5 6.5L3 13z" />,
    trash: <><path d="M3 4h10M6 4V3a1 1 0 011-1h2a1 1 0 011 1v1M5 4v9a1 1 0 001 1h4a1 1 0 001-1V4M7 7v5M9 7v5" /></>,
    sun: <><circle cx="8" cy="8" r="3" /><path d="M8 1v1M8 14v1M1 8h1M14 8h1M3 3l.8.8M12.2 12.2l.8.8M3 13l.8-.8M12.2 3.8l.8-.8" /></>,
    moon: <path d="M12 9a4 4 0 11-5-5 5 5 0 005 5z" />,
    upload: <path d="M8 11V3M5 6l3-3 3 3M3 13h10" />,
    download: <path d="M8 3v8M5 8l3 3 3-3M3 13h10" />,
    filter: <path d="M2 3h12l-4.5 5.5V13l-3 1V8.5L2 3z" />,
    notes: <path d="M3 2h7l3 3v9H3V2zM9 2v3h3" />,
    bell: <path d="M4 10V7a4 4 0 018 0v3l1 2H3l1-2zM7 13a1 1 0 002 0" />,
    clock: <><circle cx="8" cy="8" r="6" /><path d="M8 5v3.5L10 10" /></>,
  };
  const p = paths[name];
  if (!p) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {p}
    </svg>
  );
};
window.Icon = Icon;

// ── Modal shell ──
function Modal({ title, onClose, children, footer, large }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-scrim" onClick={onClose}>
      <div className={"modal" + (large ? " lg" : "")} onClick={(e) => e.stopPropagation()}>
        <div className="modal-hd">
          <h3>{title}</h3>
          <button className="btn icon ghost" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
window.Modal = Modal;

// ── Subject swatch picker ──
function ColorSwatches({ value, onChange }) {
  return (
    <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
      {SUBJECT_COLORS.map((c) => (
        <button
          key={c.id}
          onClick={() => onChange(c.id)}
          className="tt"
          data-tt={c.id}
          style={{
            width: 26, height: 26, borderRadius: 6,
            background: c.hex, border: "0",
            boxShadow: value === c.id ? "0 0 0 2px var(--bg-elev), 0 0 0 4px var(--fg)" : "inset 0 0 0 1px rgba(0,0,0,.05)",
            cursor: "default",
          }}
          aria-label={c.id}
        />
      ))}
    </div>
  );
}
window.ColorSwatches = ColorSwatches;

// ─── Subject Card (4 variants) ───
function SubjectCard({ summary, variant, onOpen, onEdit, onNotes, onDelete, onArchive, onDragStart, onDragOver, onDrop, dragging }) {
  const { subject, currentWeighted, completedCount, totalCount, completedWeight, totalWeight, goal, projected, hitGoal } = summary;
  const color = colorHex(subject.color);
  const pct = currentWeighted ?? 0;
  const completionPct = totalWeight > 0 ? (completedWeight / totalWeight) * 100 : 0;

  const commonProps = {
    className: `card subj-card v-${variant}` + (dragging ? " dragging" : ""),
    draggable: true,
    onDragStart, onDragOver, onDrop,
    onClick: onOpen,
    style: { position: "relative", cursor: "default" },
  };

  const Actions = () => (
    <div className="row hover-actions" style={{ position: "absolute", top: 8, right: 8, gap: 2 }} onClick={(e) => e.stopPropagation()}>
      <button className="btn icon ghost sm tt" data-tt="Notes" onClick={onNotes} aria-label="Notes"><Icon name="notes" size={12} /></button>
      <button className="btn icon ghost sm tt" data-tt="Edit" onClick={onEdit} aria-label="Edit"><Icon name="edit" size={12} /></button>
      <button className="btn icon ghost sm tt" data-tt="Archive" onClick={onArchive} aria-label="Archive"><Icon name="archive" size={12} /></button>
    </div>
  );

  if (variant === "rail") {
    return (
      <div {...commonProps} style={{ ...commonProps.style, paddingLeft: 22 }}>
        <span style={{ position: "absolute", left: 0, top: 12, bottom: 12, width: 4, background: color, borderRadius: 2 }} />
        <Actions />
        <div className="row" style={{ gap: 10, marginBottom: 12, alignItems: "center" }}>
          <span className="tag mono" style={{ background: "transparent", borderColor: "var(--border)" }}>{subject.code}</span>
          {hitGoal && <span className="tag" style={{ color: "var(--success)", borderColor: "color-mix(in oklch, var(--success) 30%, var(--border))", background: "color-mix(in oklch, var(--success) 8%, transparent)" }}><Icon name="check" size={10} /> Goal</span>}
        </div>
        <div style={{ fontSize: "var(--text-md)", fontWeight: 600, letterSpacing: "-0.01em", marginBottom: 6, paddingRight: 60 }}>{subject.name}</div>
        <div className="row" style={{ gap: 12, alignItems: "baseline", marginBottom: 14 }}>
          <div className="mono tnum" style={{ fontSize: "var(--text-2xl)", fontWeight: 500, letterSpacing: "-0.04em", lineHeight: 1, color: currentWeighted == null ? "var(--fg-faint)" : "var(--fg)" }}>
            {currentWeighted != null ? currentWeighted.toFixed(1) : "—"}
          </div>
          <div className="muted" style={{ fontSize: "var(--text-sm)" }}>/ goal {goal}</div>
        </div>
        <div className="bar" style={{ marginBottom: 8 }}>
          <span className="fill" style={{ width: `${Math.min(100, completionPct)}%`, background: color }} />
        </div>
        <div className="row" style={{ justifyContent: "space-between", fontSize: "var(--text-xs)" }}>
          <span className="muted">{completedCount}/{totalCount} marked · {completedWeight}% weight</span>
          <span className="faint mono">{Math.round(completionPct)}%</span>
        </div>
      </div>
    );
  }

  if (variant === "filled") {
    return (
      <div {...commonProps} style={{ ...commonProps.style, background: color, color: "white", border: "0" }}>
        <Actions />
        <div style={{ opacity: 0.75, fontSize: "var(--text-xs)", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 500, marginBottom: 6 }}>{subject.name}</div>
        <div className="row" style={{ gap: 6, alignItems: "baseline", marginBottom: 8 }}>
          <div className="mono tnum" style={{ fontSize: "var(--text-3xl)", fontWeight: 500, letterSpacing: "-0.04em", lineHeight: 1 }}>
            {currentWeighted != null ? Math.round(currentWeighted) : "—"}
          </div>
          <div style={{ opacity: 0.75, fontSize: "var(--text-sm)" }}>/100</div>
        </div>
        <div style={{ opacity: 0.85, fontSize: "var(--text-xs)" }}>{completedCount}/{totalCount} · goal {goal} · projected {projected != null ? Math.round(projected) : "—"}</div>
        <div className="bar" style={{ marginTop: 14, background: "rgba(255,255,255,.18)" }}>
          <span className="fill" style={{ width: `${Math.min(100, completionPct)}%`, background: "white" }} />
        </div>
      </div>
    );
  }

  if (variant === "mono") {
    return (
      <div {...commonProps} style={{ ...commonProps.style, fontFamily: "var(--font-mono)" }}>
        <Actions />
        <div className="row" style={{ gap: 8, fontSize: "var(--text-xs)", color: "var(--fg-faint)" }}>
          <span style={{ width: 8, height: 8, background: color, borderRadius: 2 }} />
          <span>{subject.code}.{String(subject.order || 0).padStart(2, "0").slice(-2)}</span>
        </div>
        <div style={{ fontSize: "var(--text-md)", fontWeight: 500, marginTop: 8, marginBottom: 14, paddingRight: 60, fontFamily: "var(--font-mono)" }}>{subject.name}</div>
        <div className="tnum" style={{ fontSize: "var(--text-xl)", fontWeight: 500 }}>
          {currentWeighted != null ? currentWeighted.toFixed(1) : "––.–"}%
        </div>
        <div className="hr" />
        <div className="col" style={{ gap: 4, fontSize: "var(--text-xs)" }}>
          <div className="row" style={{ justifyContent: "space-between" }}><span className="muted">GOAL</span><span>{goal}.0</span></div>
          <div className="row" style={{ justifyContent: "space-between" }}><span className="muted">DONE</span><span>{completedCount}/{totalCount}</span></div>
          <div className="row" style={{ justifyContent: "space-between" }}><span className="muted">WT_DONE</span><span>{completedWeight}/{totalWeight}</span></div>
        </div>
      </div>
    );
  }

  // "ring" variant
  if (variant === "ring") {
    const r = 28, c = 2 * Math.PI * r;
    const offset = c - (Math.min(100, pct) / 100) * c;
    return (
      <div {...commonProps}>
        <Actions />
        <div className="row" style={{ gap: 14, alignItems: "center" }}>
          <svg width="76" height="76" viewBox="0 0 76 76" style={{ flexShrink: 0 }}>
            <circle cx="38" cy="38" r={r} fill="none" stroke="var(--border)" strokeWidth="6" />
            <circle cx="38" cy="38" r={r} fill="none" stroke={color} strokeWidth="6"
                    strokeDasharray={c} strokeDashoffset={offset}
                    strokeLinecap="round"
                    transform="rotate(-90 38 38)"
                    style={{ transition: "stroke-dashoffset 0.6s ease" }} />
            <text x="38" y="42" textAnchor="middle" fontSize="16" fontWeight="600" fill="var(--fg)" style={{ fontFamily: "var(--font-mono)", letterSpacing: "-0.02em" }}>
              {currentWeighted != null ? Math.round(currentWeighted) : "—"}
            </text>
          </svg>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: "var(--text-xs)", color: "var(--fg-faint)", letterSpacing: "0.04em", textTransform: "uppercase", fontWeight: 500, marginBottom: 2 }}>{subject.code}</div>
            <div style={{ fontSize: "var(--text-md)", fontWeight: 600, letterSpacing: "-0.01em", marginBottom: 10, overflow: "hidden", textOverflow: "ellipsis", paddingRight: 48 }}>{subject.name}</div>
            <div className="muted" style={{ fontSize: "var(--text-xs)" }}>goal {goal} · {completedCount}/{totalCount}</div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
window.SubjectCard = SubjectCard;

// ─── Form fields ───
function Field({ label, children }) {
  return (
    <label className="fld">
      <span>{label}</span>
      {children}
    </label>
  );
}
window.Field = Field;
