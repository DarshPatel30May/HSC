// hero.jsx — hero widgets: weighted big-number, line graph, priority, timeline, goals
// Depends on: state.jsx, components.jsx

// ──────────────────────────────────── Weighted big-mark ────────────────
function HeroWeighted({ global, onJump }) {
  const { perSubject, aggregate, atar } = global;
  const top = [...perSubject].filter(p => p.currentWeighted != null).sort((a, b) => b.currentWeighted - a.currentWeighted);
  const trend = (() => {
    if (top.length < 2) return null;
    // compare first half vs second half of all marked assessments by date
    const all = global.series;
    if (all.length < 2) return null;
    const mid = Math.floor(all.length / 2);
    const before = all.slice(0, mid).reduce((s, x) => s + x.pct, 0) / Math.max(1, mid);
    const after = all.slice(mid).reduce((s, x) => s + x.pct, 0) / (all.length - mid);
    return after - before;
  })();

  return (
    <div className="card h-weighted" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 240 }}>
      <div className="sec-h" style={{ marginBottom: 0 }}>
        <div>
          <div style={{ fontSize: "var(--text-xs)", color: "var(--fg-faint)", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 500 }}>Weighted average</div>
          <div className="muted" style={{ fontSize: "var(--text-xs)", marginTop: 4 }}>Across all active subjects</div>
        </div>
        {trend != null && (
          <span className="tag" style={{ color: trend >= 0 ? "var(--success)" : "var(--danger)", borderColor: "var(--border)" }}>
            {trend >= 0 ? "▲" : "▼"} {Math.abs(trend).toFixed(1)} pts
          </span>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
        <div className="tnum" style={{ fontSize: "var(--text-3xl)", fontWeight: 500, letterSpacing: "-0.045em", lineHeight: 0.95, fontFamily: "var(--font-display)" }}>
          {aggregate != null ? aggregate.toFixed(1) : "—"}
        </div>
        <div className="muted" style={{ fontSize: "var(--text-md)" }}>/ 100</div>
      </div>

      <div className="row" style={{ justifyContent: "space-between", gap: 16, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
        <Stat label="ATAR estimate" value={atar != null ? atar.toFixed(2) : "—"} hint="indicative" />
        <Stat label="Subjects" value={global.perSubject.length} />
        <Stat label="Assessments marked" value={global.series.length} />
      </div>
    </div>
  );
}
function Stat({ label, value, hint }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 10, color: "var(--fg-faint)", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 500 }}>{label}</div>
      <div className="tnum mono" style={{ fontSize: "var(--text-md)", fontWeight: 500, marginTop: 4 }}>{value}</div>
      {hint && <div className="faint" style={{ fontSize: 10, marginTop: 2 }}>{hint}</div>}
    </div>
  );
}
window.HeroWeighted = HeroWeighted;

// ──────────────────────────────────── Line graph ────────────────────────
function HeroGraph({ global, subjects, accentHex }) {
  const series = global.series;
  const [filter, setFilter] = React.useState("all");
  const [hover, setHover] = React.useState(null);

  const filtered = filter === "all" ? series : series.filter(s => s.subjectId === filter);

  // group by subject for multi-line if all
  const W = 720, H = 200, P = { l: 40, r: 16, t: 12, b: 28 };

  if (filtered.length === 0) {
    return (
      <div className="card h-graph" style={{ minHeight: 240, display: "flex", flexDirection: "column" }}>
        <div className="sec-h" style={{ marginBottom: 8 }}>
          <h2>Performance over time</h2>
        </div>
        <EmptyMini icon="chart" label="Mark assessments to see your trend" />
      </div>
    );
  }

  const dates = [...new Set(filtered.map(s => s.date))].sort();
  const minDate = new Date(dates[0]).getTime();
  const maxDate = new Date(dates[dates.length - 1]).getTime();
  const xRange = Math.max(1, maxDate - minDate);

  const x = (d) => P.l + ((new Date(d).getTime() - minDate) / xRange) * (W - P.l - P.r);
  const y = (pct) => P.t + (1 - pct / 100) * (H - P.t - P.b);

  const subjectIds = filter === "all"
    ? [...new Set(filtered.map(s => s.subjectId))]
    : [filter];

  // gridlines
  const yTicks = [0, 25, 50, 75, 100];

  return (
    <div className="card h-graph" style={{ minHeight: 240, display: "flex", flexDirection: "column" }}>
      <div className="sec-h" style={{ marginBottom: 8 }}>
        <h2>Performance over time</h2>
        <select className="field" style={{ width: 160, height: 28, fontSize: "var(--text-xs)" }} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All subjects</option>
          {subjects.filter(s => !s.archived).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>
      <div style={{ flex: 1, minHeight: 200, position: "relative" }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="graph-svg" preserveAspectRatio="none">
          {/* grid */}
          <g className="grid">
            {yTicks.map(t => (
              <line key={t} x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} />
            ))}
          </g>
          <g className="axis">
            {yTicks.map(t => (
              <text key={t} x={P.l - 6} y={y(t) + 3} textAnchor="end">{t}</text>
            ))}
          </g>
          {/* lines */}
          {subjectIds.map(sid => {
            const subj = subjects.find(s => s.id === sid);
            if (!subj) return null;
            const color = colorHex(subj.color);
            const points = filtered.filter(p => p.subjectId === sid).sort((a, b) => a.date.localeCompare(b.date));
            if (points.length === 0) return null;
            const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(p.date)},${y(p.pct)}`).join(" ");
            return (
              <g key={sid}>
                <path d={path} className="line" stroke={color} />
                {points.map((p, i) => (
                  <circle key={i} className="dot" cx={x(p.date)} cy={y(p.pct)} r={3.5} fill={color}
                          onMouseEnter={() => setHover({ ...p, subj })}
                          onMouseLeave={() => setHover(null)} />
                ))}
              </g>
            );
          })}
          {/* x labels: min, mid, max */}
          <g className="axis">
            <text x={P.l} y={H - 8}>{fmtDate(dates[0])}</text>
            {dates.length > 2 && <text x={W / 2} y={H - 8} textAnchor="middle">{fmtDate(dates[Math.floor(dates.length / 2)])}</text>}
            <text x={W - P.r} y={H - 8} textAnchor="end">{fmtDate(dates[dates.length - 1])}</text>
          </g>
        </svg>
        {hover && (
          <div style={{
            position: "absolute",
            left: `${(x(hover.date) / W) * 100}%`,
            top: -8, transform: "translateX(-50%)",
            background: "var(--bg-elev)", border: "1px solid var(--border)",
            borderRadius: 6, padding: "6px 10px", fontSize: "var(--text-xs)",
            boxShadow: "var(--shadow)", pointerEvents: "none", whiteSpace: "nowrap",
          }}>
            <div className="row" style={{ gap: 6 }}>
              <span className="dot" style={{ background: colorHex(hover.subj.color) }} />
              <span className="bold">{hover.subj.name}</span>
            </div>
            <div className="muted" style={{ marginTop: 2 }}>{hover.name}</div>
            <div className="tnum mono" style={{ fontSize: "var(--text-sm)", marginTop: 2 }}>{hover.pct.toFixed(1)}% · {fmtDate(hover.date)}</div>
          </div>
        )}
      </div>
      {/* legend */}
      <div className="row" style={{ flexWrap: "wrap", gap: 10, marginTop: 8, fontSize: "var(--text-xs)" }}>
        {subjectIds.map(sid => {
          const s = subjects.find(x => x.id === sid);
          if (!s) return null;
          return (
            <div key={sid} className="row" style={{ gap: 5 }}>
              <span className="dot" style={{ background: colorHex(s.color) }} />
              <span className="muted">{s.name}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
window.HeroGraph = HeroGraph;

function EmptyMini({ icon, label }) {
  return (
    <div style={{ flex: 1, display: "grid", placeItems: "center", color: "var(--fg-faint)", fontSize: "var(--text-sm)", textAlign: "center" }}>
      <div>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "var(--bg-sunken)", display: "grid", placeItems: "center", margin: "0 auto 10px", color: "var(--fg-muted)" }}>
          <Icon name={icon} size={16} />
        </div>
        {label}
      </div>
    </div>
  );
}
window.EmptyMini = EmptyMini;

// ──────────────────────────────────── Priority list ────────────────────
function HeroPriority({ global, subjects, onOpenAssessment }) {
  const items = global.priorityList.slice(0, 6);
  return (
    <div className="card h-priority" style={{ minHeight: 240 }}>
      <div className="sec-h">
        <div>
          <h2>Focus next</h2>
          <div className="sub">Highest impact assessments, ranked</div>
        </div>
        {items.length > 0 && (
          <span className="tag" style={{ color: "var(--accent)", borderColor: "color-mix(in oklch, var(--accent) 35%, var(--border))", background: "var(--accent-soft)" }}>
            <Icon name="sparkle" size={11} /> {items.length}
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <EmptyMini icon="check" label="Nothing pressing — clear head." />
      ) : (
        <div className="col" style={{ gap: 2 }}>
          {items.map((it, i) => {
            const color = colorHex(it.subj.color);
            return (
              <div key={it.a.id} className="row" style={{ gap: 12, padding: "8px 4px", borderBottom: i < items.length - 1 ? "1px solid var(--border)" : "0", cursor: "default" }}
                   onClick={() => onOpenAssessment(it.a)}>
                <div className="mono tnum faint" style={{ width: 18, fontSize: 11, textAlign: "right" }}>{i + 1}</div>
                <span style={{ width: 3, height: 28, background: color, borderRadius: 2, flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "var(--text-sm)", fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.a.name}</div>
                  <div className="muted row" style={{ gap: 6, fontSize: "var(--text-xs)", marginTop: 2 }}>
                    <span>{it.subj.name}</span>
                    <span className="faint">·</span>
                    <span>{it.a.weight}% weight</span>
                  </div>
                </div>
                <span className={"status " + it.s}>{relativeDate(it.a.dueDate)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
window.HeroPriority = HeroPriority;

// ──────────────────────────────────── Timeline ────────────────────────
function HeroTimeline({ global, subjects, onOpenAssessment }) {
  const upcoming = global.upcoming.slice(0, 12);
  const days = 42; // 6 weeks
  const today = new Date(todayISO());
  const end = new Date(today); end.setDate(today.getDate() + days);

  return (
    <div className="card h-timeline" style={{ minHeight: 240 }}>
      <div className="sec-h">
        <div>
          <h2>Next 6 weeks</h2>
          <div className="sub">Upcoming assessments timeline</div>
        </div>
        <span className="tag mono">{upcoming.length} upcoming</span>
      </div>

      {upcoming.length === 0 ? (
        <EmptyMini icon="calendar" label="No upcoming assessments scheduled" />
      ) : (
        <>
          {/* track */}
          <div style={{ position: "relative", height: 56, marginTop: 12, marginBottom: 16 }}>
            <div style={{ position: "absolute", left: 0, right: 0, top: 28, height: 2, background: "var(--border)" }} />
            {[0, 7, 14, 21, 28, 35, 42].map(d => (
              <div key={d} style={{ position: "absolute", left: `${(d / days) * 100}%`, top: 22, transform: "translateX(-50%)" }}>
                <div style={{ width: 1, height: 14, background: "var(--border-strong)" }} />
                <div className="faint mono" style={{ fontSize: 10, marginTop: 4, textAlign: "center" }}>
                  {d === 0 ? "now" : `+${d}d`}
                </div>
              </div>
            ))}
            {upcoming.filter(a => {
              const d = new Date(a.dueDate);
              return d >= today && d <= end;
            }).map(a => {
              const d = new Date(a.dueDate);
              const offset = (d - today) / 86400000;
              const subj = subjects.find(s => s.id === a.subjectId);
              if (!subj) return null;
              const color = colorHex(subj.color);
              const status = statusOf(a);
              return (
                <button key={a.id}
                        onClick={() => onOpenAssessment(a)}
                        className="tt"
                        data-tt={`${a.name} · ${subj.name} · ${fmtDate(a.dueDate)}`}
                        style={{
                          position: "absolute",
                          left: `${(offset / days) * 100}%`,
                          top: 21,
                          transform: "translateX(-50%)",
                          width: 12 + a.weight * 0.4, height: 12 + a.weight * 0.4,
                          borderRadius: "50%",
                          background: color,
                          border: status === "due" ? "2px solid var(--warning)" : "0",
                          appearance: "none",
                          padding: 0,
                          cursor: "default",
                          boxShadow: "0 0 0 3px var(--bg-elev)",
                        }} />
              );
            })}
          </div>
          {/* upcoming list */}
          <div className="col" style={{ gap: 0 }}>
            {upcoming.slice(0, 4).map(a => {
              const subj = subjects.find(s => s.id === a.subjectId);
              if (!subj) return null;
              const color = colorHex(subj.color);
              return (
                <div key={a.id} className="row" style={{ gap: 10, padding: "8px 0", borderTop: "1px solid var(--border)", cursor: "default" }} onClick={() => onOpenAssessment(a)}>
                  <span className="dot" style={{ background: color }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "var(--text-sm)", fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.name}</div>
                    <div className="muted" style={{ fontSize: "var(--text-xs)" }}>{subj.name}</div>
                  </div>
                  <div className="mono tnum" style={{ fontSize: "var(--text-sm)" }}>{relativeDate(a.dueDate)}</div>
                  <div className="muted mono tnum" style={{ fontSize: "var(--text-xs)", width: 36, textAlign: "right" }}>{a.weight}%</div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
window.HeroTimeline = HeroTimeline;

// ──────────────────────────────────── Goal vs Actual ────────────────────
function HeroGoals({ global, onJump }) {
  const rows = global.perSubject;
  if (rows.length === 0) return null;
  return (
    <div className="card h-goals">
      <div className="sec-h">
        <div>
          <h2>Goal vs. actual</h2>
          <div className="sub">What you need on remaining work to land your target</div>
        </div>
      </div>
      <div className="col" style={{ gap: 14 }}>
        {rows.map(r => {
          const color = colorHex(r.subject.color);
          const goal = r.goal;
          const current = r.currentWeighted;
          const target = r.targetNeeded;
          const trackMax = 100;
          return (
            <div key={r.subject.id} className="row" style={{ gap: 14, alignItems: "center" }}>
              <div style={{ width: 160, flexShrink: 0 }}>
                <div className="row" style={{ gap: 8 }}>
                  <span className="dot" style={{ background: color }} />
                  <div style={{ fontWeight: 500, fontSize: "var(--text-sm)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.subject.name}</div>
                </div>
                <div className="muted mono" style={{ fontSize: "var(--text-xs)", marginTop: 2 }}>
                  goal {goal}% · {r.completedWeight}/{r.totalWeight}% done
                </div>
              </div>
              <div style={{ flex: 1, position: "relative", height: 32 }}>
                {/* base track */}
                <div style={{ position: "absolute", left: 0, right: 0, top: 14, height: 4, background: "var(--bg-sunken)", borderRadius: 2 }} />
                {/* current weighted bar */}
                {current != null && (
                  <div style={{ position: "absolute", left: 0, top: 14, height: 4, width: `${Math.min(100, current)}%`, background: color, borderRadius: 2 }} />
                )}
                {/* goal marker */}
                <div style={{ position: "absolute", left: `${goal}%`, top: 7, height: 18, width: 2, background: "var(--fg)", transform: "translateX(-50%)" }} />
                <div className="mono" style={{ position: "absolute", left: `${goal}%`, top: -2, fontSize: 10, color: "var(--fg-muted)", transform: "translateX(-50%)" }}>goal</div>
                {/* current label */}
                {current != null && (
                  <div className="mono tnum" style={{ position: "absolute", left: `${Math.min(100, current)}%`, top: 22, fontSize: 10, color: "var(--fg)", transform: "translateX(-50%)" }}>
                    {current.toFixed(1)}
                  </div>
                )}
              </div>
              <div style={{ width: 140, flexShrink: 0, textAlign: "right" }}>
                {target == null ? (
                  <span className="muted mono" style={{ fontSize: "var(--text-xs)" }}>—</span>
                ) : target <= 0 ? (
                  <span className="tag" style={{ color: "var(--success)", borderColor: "color-mix(in oklch, var(--success) 30%, var(--border))", background: "color-mix(in oklch, var(--success) 8%, transparent)" }}>
                    <Icon name="check" size={10} /> Locked in
                  </span>
                ) : target > 100 ? (
                  <span className="tag" style={{ color: "var(--danger)" }}>Out of reach</span>
                ) : (
                  <div className="mono tnum" style={{ fontSize: "var(--text-sm)" }}>
                    need <span className="bold">{target.toFixed(1)}%</span>
                    <div className="faint" style={{ fontSize: 10 }}>on remaining {r.remainingWeight}%</div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
window.HeroGoals = HeroGoals;

// ─── Sparkline (subject inline) ───
function Sparkline({ points, color, height = 28 }) {
  if (!points || points.length < 2) return null;
  const W = 100, H = height;
  const xs = points.map((_, i) => (i / (points.length - 1)) * W);
  const ys = points.map(p => H - (p / 100) * H);
  const path = xs.map((x, i) => `${i === 0 ? "M" : "L"}${x},${ys[i]}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="spark" preserveAspectRatio="none" style={{ height }}>
      <path d={path} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
window.Sparkline = Sparkline;
