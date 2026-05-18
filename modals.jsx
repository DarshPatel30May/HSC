// modals.jsx — subject modal, assessment modal, notes drawer, import/export, cmd palette, confetti

// ─── Subject modal ──────────────────────────────────────────────
function SubjectModal({ initial, onSave, onClose, onDelete }) {
  const isEdit = !!initial?.id;
  const [name, setName] = React.useState(initial?.name || "");
  const [code, setCode] = React.useState(initial?.code || "");
  const [color, setColor] = React.useState(initial?.color || "iris");
  const [goal, setGoal] = React.useState(initial?.goal ?? 85);
  const nameRef = React.useRef(null);
  React.useEffect(() => { nameRef.current?.focus(); }, []);

  const submit = () => {
    if (!name.trim()) { nameRef.current?.focus(); return; }
    onSave({
      ...initial,
      name: name.trim(),
      code: code.trim().toUpperCase().slice(0, 5) || name.trim().slice(0, 3).toUpperCase(),
      color,
      goal: Math.max(0, Math.min(100, Number(goal) || 0)),
    });
    onClose();
  };

  return (
    <Modal title={isEdit ? "Edit subject" : "New subject"} onClose={onClose}
      footer={
        <>
          {isEdit && <button className="btn danger" onClick={() => { if (confirm(`Delete "${initial.name}" and all its assessments?`)) { onDelete(initial.id); onClose(); } }}>Delete</button>}
          <div className="flex1" />
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={submit}>{isEdit ? "Save" : "Create subject"}</button>
        </>
      }>
      <Field label="Subject name">
        <input ref={nameRef} className="field" value={name} onChange={(e) => setName(e.target.value)}
               placeholder="e.g. English Advanced, Physics, Legal Studies"
               onKeyDown={(e) => { if (e.key === "Enter") submit(); }} />
      </Field>
      <div className="row" style={{ gap: 12 }}>
        <div style={{ flex: 1 }}>
          <Field label="Short code">
            <input className="field mono" value={code} onChange={(e) => setCode(e.target.value)} placeholder={name ? name.slice(0, 3).toUpperCase() : "ENG"} maxLength={5} style={{ textTransform: "uppercase" }} />
          </Field>
        </div>
        <div style={{ flex: 1 }}>
          <Field label="Goal %">
            <input className="field mono" type="number" min="0" max="100" value={goal} onChange={(e) => setGoal(e.target.value)} />
          </Field>
        </div>
      </div>
      <Field label="Colour">
        <ColorSwatches value={color} onChange={setColor} />
      </Field>
    </Modal>
  );
}
window.SubjectModal = SubjectModal;

// ─── Assessment modal ───────────────────────────────────────────
function AssessmentModal({ initial, subjects, defaultSubjectId, onSave, onClose, onDelete }) {
  const isEdit = !!initial?.id;
  const [subjectId, setSubjectId] = React.useState(initial?.subjectId || defaultSubjectId || subjects[0]?.id || "");
  const [name, setName] = React.useState(initial?.name || "");
  const [weight, setWeight] = React.useState(initial?.weight ?? 20);
  const [dueDate, setDueDate] = React.useState(initial?.dueDate || todayISO());
  const [marks, setMarks] = React.useState(initial?.marks ?? "");
  const [maxMarks, setMaxMarks] = React.useState(initial?.maxMarks ?? 100);
  const [status, setStatus] = React.useState(initial?.status || "upcoming");
  const [notesText, setNotesText] = React.useState(initial?.notes || "");
  const nameRef = React.useRef(null);
  React.useEffect(() => { nameRef.current?.focus(); }, []);

  const submit = () => {
    if (!subjectId || !name.trim()) { nameRef.current?.focus(); return; }
    onSave({
      ...initial,
      subjectId, name: name.trim(),
      weight: Number(weight) || 0,
      dueDate,
      marks: marks === "" || marks == null ? null : Number(marks),
      maxMarks: Number(maxMarks) || 100,
      status: marks !== "" && marks != null ? "marked" : status,
      notes: notesText,
    });
    onClose();
  };

  return (
    <Modal title={isEdit ? "Edit assessment" : "New assessment"} onClose={onClose} large
      footer={
        <>
          {isEdit && <button className="btn danger" onClick={() => { if (confirm(`Delete "${initial.name}"?`)) { onDelete(initial.id); onClose(); } }}>Delete</button>}
          <div className="flex1" />
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={submit}>{isEdit ? "Save" : "Create"}</button>
        </>
      }>
      <Field label="Subject">
        <select className="field" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
          {subjects.length === 0 && <option value="">No subjects — create one first</option>}
          {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </Field>
      <Field label="Assessment name">
        <input ref={nameRef} className="field" value={name} onChange={(e) => setName(e.target.value)}
               placeholder="e.g. Module B Essay, Quarterly Test, HSC Trial"
               onKeyDown={(e) => { if (e.key === "Enter" && e.metaKey) submit(); }} />
      </Field>
      <div className="row" style={{ gap: 12 }}>
        <div style={{ flex: 1 }}>
          <Field label="Due date">
            <input className="field" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
        </div>
        <div style={{ flex: 1 }}>
          <Field label="Weight %">
            <input className="field mono" type="number" min="0" max="100" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </Field>
        </div>
        <div style={{ flex: 1 }}>
          <Field label="Status">
            <select className="field" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="upcoming">Upcoming</option>
              <option value="due">Due soon</option>
              <option value="done">Submitted</option>
            </select>
          </Field>
        </div>
      </div>
      <div className="hr" />
      <div style={{ fontSize: "var(--text-xs)", color: "var(--fg-muted)", marginBottom: -4, fontWeight: 500 }}>
        Marks <span className="faint">— add anytime, even after the due date. Your due date won't change.</span>
      </div>
      <div className="row" style={{ gap: 12 }}>
        <div style={{ flex: 1 }}>
          <Field label="Marks earned">
            <input className="field mono" type="number" min="0" step="0.1" value={marks} onChange={(e) => setMarks(e.target.value)} placeholder="leave blank if unmarked" />
          </Field>
        </div>
        <div style={{ flex: 1 }}>
          <Field label="Out of">
            <input className="field mono" type="number" min="1" value={maxMarks} onChange={(e) => setMaxMarks(e.target.value)} />
          </Field>
        </div>
        <div style={{ flex: 1 }}>
          <Field label="Percentage">
            <div className="field mono" style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", color: "var(--fg-muted)" }}>
              {marks === "" || marks == null ? "—" : `${((Number(marks) / Number(maxMarks)) * 100).toFixed(1)}%`}
            </div>
          </Field>
        </div>
      </div>
      <Field label="Notes">
        <textarea className="field" value={notesText} onChange={(e) => setNotesText(e.target.value)} placeholder="Feedback, study plan, breakdown…" />
      </Field>
    </Modal>
  );
}
window.AssessmentModal = AssessmentModal;

// ─── Notes drawer ───────────────────────────────────────────────
function NotesDrawer({ subject, assessments, onClose, onSaveSubject, onOpenAssessment }) {
  const [text, setText] = React.useState(subject?.notes || "");
  React.useEffect(() => { setText(subject?.notes || ""); }, [subject?.id]);
  if (!subject) return null;
  const items = assessments.filter(a => a.subjectId === subject.id);
  const summary = computeSubject(subject, assessments);
  const color = colorHex(subject.color);

  const save = () => {
    onSaveSubject(subject.id, { notes: text });
  };

  return (
    <>
      <div className="drawer-scrim" onClick={() => { save(); onClose(); }} />
      <div className="drawer">
        <div className="row" style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", gap: 10 }}>
          <span style={{ width: 14, height: 14, borderRadius: 4, background: color }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "var(--text-md)", fontWeight: 600, letterSpacing: "-0.01em" }}>{subject.name}</div>
            <div className="muted" style={{ fontSize: "var(--text-xs)" }}>
              {summary.currentWeighted != null ? summary.currentWeighted.toFixed(1) + "% weighted" : "no marks yet"} · goal {subject.goal}%
            </div>
          </div>
          <button className="btn icon ghost" onClick={() => { save(); onClose(); }} aria-label="Close"><Icon name="x" /></button>
        </div>

        <div style={{ padding: "14px 20px 0", display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          <div style={{ fontSize: 10, color: "var(--fg-faint)", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 500, marginBottom: 6 }}>Notes</div>
          <textarea className="notes-textarea" value={text} onChange={(e) => setText(e.target.value)} onBlur={save}
                    placeholder={`Strategy, study habits, questions for ${subject.name}…`} />
        </div>

        <div style={{ padding: "0 20px 20px", borderTop: "1px solid var(--border)", paddingTop: 14 }}>
          <div style={{ fontSize: 10, color: "var(--fg-faint)", letterSpacing: "0.06em", textTransform: "uppercase", fontWeight: 500, marginBottom: 8 }}>Assessments ({items.length})</div>
          <div className="col" style={{ gap: 0, maxHeight: 240, overflowY: "auto" }}>
            {items.length === 0 && <div className="muted" style={{ fontSize: "var(--text-sm)", padding: "8px 0" }}>None yet</div>}
            {items.map(a => (
              <div key={a.id} className="row" style={{ gap: 8, padding: "8px 0", borderTop: "1px solid var(--border)" }} onClick={() => onOpenAssessment(a)}>
                <span className={"status " + statusOf(a)} style={{ height: 18, fontSize: 10 }}>{statusOf(a)}</span>
                <div style={{ flex: 1, fontSize: "var(--text-sm)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{a.name}</div>
                <div className="mono tnum faint" style={{ fontSize: "var(--text-xs)" }}>
                  {a.marks != null ? `${((a.marks / a.maxMarks) * 100).toFixed(0)}%` : "—"} · {a.weight}%
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
window.NotesDrawer = NotesDrawer;

// ─── Confetti ────────────────────────────────────────────────────
function fireConfetti() {
  const layer = document.createElement("div");
  layer.className = "confetti";
  const colors = ["oklch(0.58 0.18 280)", "oklch(0.74 0.14 70)", "oklch(0.62 0.14 155)", "oklch(0.65 0.18 15)", "oklch(0.65 0.14 230)"];
  for (let i = 0; i < 90; i++) {
    const el = document.createElement("i");
    el.style.left = (Math.random() * 100) + "%";
    el.style.background = colors[i % colors.length];
    el.style.animationDuration = (1.6 + Math.random() * 1.2) + "s";
    el.style.animationDelay = (Math.random() * 0.4) + "s";
    el.style.transform = `rotate(${Math.random() * 360}deg)`;
    el.style.opacity = 0.95;
    layer.appendChild(el);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 3200);
}
window.fireConfetti = fireConfetti;

// ─── Command palette (Cmd-K) ────────────────────────────────────
function CommandPalette({ open, onClose, commands }) {
  const [q, setQ] = React.useState("");
  const [sel, setSel] = React.useState(0);
  const inputRef = React.useRef(null);

  React.useEffect(() => {
    if (open) { setQ(""); setSel(0); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [open]);

  const filtered = React.useMemo(() => {
    if (!q.trim()) return commands;
    const s = q.toLowerCase();
    return commands.filter(c => (c.name + " " + (c.group || "") + " " + (c.keywords || "")).toLowerCase().includes(s));
  }, [q, commands]);

  React.useEffect(() => { setSel(0); }, [q]);

  if (!open) return null;

  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel(s => Math.min(filtered.length - 1, s + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setSel(s => Math.max(0, s - 1)); }
    if (e.key === "Enter") { e.preventDefault(); filtered[sel]?.run(); onClose(); }
    if (e.key === "Escape") { e.preventDefault(); onClose(); }
  };

  // group consecutive by .group
  const rows = [];
  let lastGroup = null;
  filtered.forEach((c, i) => {
    if (c.group !== lastGroup) { rows.push({ kind: "group", label: c.group || "" }); lastGroup = c.group; }
    rows.push({ kind: "item", c, i });
  });

  return (
    <div className="cmdk-scrim" onClick={onClose}>
      <div className="cmdk" onClick={(e) => e.stopPropagation()}>
        <div className="cmdk-input">
          <Icon name="search" size={16} />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
                 placeholder="Search subjects, assessments, jump to view…" />
          <span className="kbd">esc</span>
        </div>
        <div className="cmdk-list">
          {rows.length === 0 && <div className="muted" style={{ padding: 20, textAlign: "center", fontSize: "var(--text-sm)" }}>No matches</div>}
          {rows.map((r, idx) => r.kind === "group" ? (
            <div key={idx} className="cmdk-group">{r.label}</div>
          ) : (
            <div key={idx}
                 className={"cmdk-item" + (r.i === sel ? " sel" : "")}
                 onMouseEnter={() => setSel(r.i)}
                 onClick={() => { r.c.run(); onClose(); }}>
              {r.c.icon && <Icon name={r.c.icon} size={14} />}
              {r.c.color && <span className="dot" style={{ background: r.c.color }} />}
              <span className="name">{r.c.name}</span>
              {r.c.hint && <span className="hint">{r.c.hint}</span>}
              {r.c.shortcut && <span className="kbd">{r.c.shortcut}</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
window.CommandPalette = CommandPalette;

// ─── Import/Export modal ────────────────────────────────────────
function ImportExportModal({ state, onImport, onClose }) {
  const [tab, setTab] = React.useState("export");
  const [importText, setImportText] = React.useState("");
  const fileRef = React.useRef(null);

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `assessments-${todayISO()}.json`;
    a.click();
  };

  const exportCSV = () => {
    const rows = [
      ["Subject", "Assessment", "Due Date", "Weight %", "Marks", "Out Of", "Percentage", "Status", "Notes"]
    ];
    state.assessments.forEach(a => {
      const subj = state.subjects.find(s => s.id === a.subjectId);
      const pct = a.marks != null ? ((a.marks / a.maxMarks) * 100).toFixed(2) : "";
      rows.push([
        subj?.name || "",
        a.name, a.dueDate || "", a.weight, a.marks ?? "", a.maxMarks, pct, statusOf(a), (a.notes || "").replace(/\n/g, " "),
      ]);
    });
    const csv = rows.map(r => r.map(x => `"${String(x).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `assessments-${todayISO()}.csv`;
    a.click();
  };

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setImportText(reader.result);
    reader.readAsText(f);
  };

  const doImport = () => {
    try {
      const parsed = JSON.parse(importText);
      onImport(parsed);
      onClose();
    } catch (e) {
      alert("Could not parse JSON: " + e.message);
    }
  };

  return (
    <Modal title="Import & export" onClose={onClose} large>
      <div className="seg" style={{ marginBottom: 8 }}>
        <button className={tab === "export" ? "active" : ""} onClick={() => setTab("export")}>Export</button>
        <button className={tab === "import" ? "active" : ""} onClick={() => setTab("import")}>Import</button>
      </div>
      {tab === "export" && (
        <>
          <div className="muted" style={{ fontSize: "var(--text-sm)" }}>Download a snapshot of all subjects and assessments. JSON preserves everything (re-importable). CSV is for spreadsheets.</div>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn primary" onClick={exportJSON}><Icon name="download" size={12} /> Download JSON</button>
            <button className="btn" onClick={exportCSV}><Icon name="download" size={12} /> Download CSV</button>
          </div>
        </>
      )}
      {tab === "import" && (
        <>
          <div className="muted" style={{ fontSize: "var(--text-sm)" }}>Paste a JSON snapshot or pick a file. This will replace your current subjects & assessments.</div>
          <div className="row" style={{ gap: 8 }}>
            <input ref={fileRef} type="file" accept=".json,application/json" onChange={onFile} style={{ display: "none" }} />
            <button className="btn" onClick={() => fileRef.current?.click()}><Icon name="upload" size={12} /> Choose file…</button>
          </div>
          <textarea className="field" rows={10} value={importText} onChange={(e) => setImportText(e.target.value)}
                    placeholder='{"subjects": [...], "assessments": [...]}' style={{ fontFamily: "var(--font-mono)", fontSize: 12 }} />
          <div className="row">
            <div className="flex1" />
            <button className="btn primary" onClick={doImport} disabled={!importText.trim()}>Import data</button>
          </div>
        </>
      )}
    </Modal>
  );
}
window.ImportExportModal = ImportExportModal;
