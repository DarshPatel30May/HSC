// app.jsx — main shell: onboarding, sidenav, dashboard, assessments view
// All components from other files are on window.

const App = () => {
  const store = useStore();
  const { state } = store;

  // local UI state
  const [view, setView] = React.useState("dashboard");  // dashboard | assessments | subjects
  const [subjectModal, setSubjectModal] = React.useState(null); // { initial }
  const [assessmentModal, setAssessmentModal] = React.useState(null); // { initial, defaultSubjectId }
  const [notesSubjectId, setNotesSubjectId] = React.useState(null);
  const [importOpen, setImportOpen] = React.useState(false);
  const [cmdkOpen, setCmdkOpen] = React.useState(false);

  // tweaks
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);

  // apply theme/density/font to <html>
  React.useEffect(() => { document.documentElement.dataset.theme = t.theme; }, [t.theme]);
  React.useEffect(() => { document.documentElement.dataset.density = t.density; }, [t.density]);
  React.useEffect(() => { document.documentElement.dataset.font = t.fontPair; }, [t.fontPair]);
  React.useEffect(() => {
    // accent stored as hex
    const hex = t.accent || ACCENT_OPTIONS[0].hex;
    document.documentElement.style.setProperty("--accent", hex);
    document.documentElement.style.setProperty("--accent-soft", `color-mix(in srgb, ${hex} 12%, transparent)`);
    // best-effort accent-fg: white for dark accents
    document.documentElement.style.setProperty("--accent-fg", "#ffffff");
  }, [t.accent]);

  // sample controls bridge (from tweaks panel)
  React.useEffect(() => {
    const onLoad = () => store.loadSampleKit();
    const onClear = () => store.clearAll();
    window.addEventListener("compass:loadSample", onLoad);
    window.addEventListener("compass:clearAll", onClear);
    return () => {
      window.removeEventListener("compass:loadSample", onLoad);
      window.removeEventListener("compass:clearAll", onClear);
    };
  }, [store]);

  // computed
  const activeSubjects = state.subjects.filter(s => !s.archived).sort((a, b) => (a.order || 0) - (b.order || 0));
  const archivedSubjects = state.subjects.filter(s => s.archived);
  const global = React.useMemo(() => computeGlobal(state), [state]);

  // celebrate on goal hit
  const prevHitsRef = React.useRef(new Set());
  React.useEffect(() => {
    const currentHits = new Set(global.perSubject.filter(p => p.hitGoal).map(p => p.subject.id));
    currentHits.forEach(id => {
      if (!prevHitsRef.current.has(id)) {
        fireConfetti();
      }
    });
    prevHitsRef.current = currentHits;
  }, [global.perSubject]);

  // ── global keyboard shortcuts (declared before any conditional return) ──
  React.useEffect(() => {
    const onKey = (e) => {
      const meta = e.metaKey || e.ctrlKey;
      if (meta && e.key.toLowerCase() === "k") { e.preventDefault(); setCmdkOpen(o => !o); return; }
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === "/" && !meta) { e.preventDefault(); setCmdkOpen(true); }
      if (e.key.toLowerCase() === "s" && !meta) { e.preventDefault(); setSubjectModal({ initial: null }); }
      if (e.key.toLowerCase() === "a" && !meta) { e.preventDefault(); setAssessmentModal({ initial: null }); }
      if (e.key.toLowerCase() === "g" && !meta) { e.preventDefault(); setView("dashboard"); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ── empty / onboarding state ──
  if (state.subjects.length === 0) {
    return <>
      <Onboarding
        onAddFirst={() => setSubjectModal({ initial: null })}
        onLoadSample={() => store.loadSampleKit()}
      />
      {subjectModal && (
        <SubjectModal initial={subjectModal.initial} onSave={(s) => store.addSubject(s)} onClose={() => setSubjectModal(null)} onDelete={store.deleteSubject} />
      )}
      <TweaksPanelWrapped t={t} setTweak={setTweak} />
    </>;
  }

  // ── cmd-K commands ──
  const commands = [
    { group: "Create", icon: "plus", name: "New subject", shortcut: "S", run: () => setSubjectModal({ initial: null }) },
    { group: "Create", icon: "plus", name: "New assessment", shortcut: "A", run: () => setAssessmentModal({ initial: null }) },
    { group: "Navigate", icon: "grid", name: "Dashboard", run: () => setView("dashboard") },
    { group: "Navigate", icon: "list", name: "All assessments", run: () => setView("assessments") },
    { group: "Navigate", icon: "book", name: "All subjects", run: () => setView("subjects") },
    ...activeSubjects.map(s => ({
      group: "Open subject",
      color: colorHex(s.color),
      name: s.name,
      hint: s.code,
      keywords: s.code,
      run: () => setNotesSubjectId(s.id),
    })),
    ...state.assessments.filter(a => a.marks == null).slice(0, 12).map(a => {
      const subj = state.subjects.find(s => s.id === a.subjectId);
      return {
        group: "Open assessment",
        icon: "calendar",
        name: a.name,
        hint: subj?.name,
        run: () => setAssessmentModal({ initial: a }),
      };
    }),
    { group: "Data", icon: "upload", name: "Import / export…", run: () => setImportOpen(true) },
    { group: "Data", icon: "sparkle", name: "Load HSC sample subjects", run: () => { if (confirm("Replace your data with the HSC sample kit?")) store.loadSampleKit(); } },
    { group: "Data", icon: "trash", name: "Clear everything", run: () => { if (confirm("Delete ALL subjects and assessments? This cannot be undone.")) store.clearAll(); } },
    { group: "Theme", icon: t.theme === "dark" ? "sun" : "moon", name: t.theme === "dark" ? "Switch to light mode" : "Switch to dark mode", run: () => setTweak("theme", t.theme === "dark" ? "light" : "dark") },
  ];

  // notes drawer subject
  const notesSubject = state.subjects.find(s => s.id === notesSubjectId);

  return (
    <>
      <div className="app">
        <Topbar
          streak={state.settings.streak}
          theme={t.theme}
          onCmdK={() => setCmdkOpen(true)}
          onToggleTheme={() => setTweak("theme", t.theme === "dark" ? "light" : "dark")}
          onNewAssessment={() => setAssessmentModal({ initial: null })}
        />
        <Sidenav
          view={view} setView={setView}
          subjects={activeSubjects}
          archivedCount={archivedSubjects.length}
          assessments={state.assessments}
          onNewSubject={() => setSubjectModal({ initial: null })}
          onEditSubject={(s) => setSubjectModal({ initial: s })}
          onOpenSubjectNotes={(id) => setNotesSubjectId(id)}
          onReorder={store.reorderSubjects}
          onImport={() => setImportOpen(true)}
        />
        <div className="main">
          <div className="main-inner">
            {view === "dashboard" && (
              <Dashboard
                state={state} global={global}
                cardStyle={t.cardStyle}
                heroOrder={t.heroOrder}
                onNewSubject={() => setSubjectModal({ initial: null })}
                onNewAssessment={() => setAssessmentModal({ initial: null })}
                onEditSubject={(s) => setSubjectModal({ initial: s })}
                onOpenSubjectNotes={(id) => setNotesSubjectId(id)}
                onArchiveSubject={(id) => store.updateSubject(id, { archived: true })}
                onReorder={store.reorderSubjects}
                onOpenAssessment={(a) => setAssessmentModal({ initial: a })}
              />
            )}
            {view === "assessments" && (
              <AssessmentsView
                state={state}
                onNew={(defaultSubjectId) => setAssessmentModal({ initial: null, defaultSubjectId })}
                onEdit={(a) => setAssessmentModal({ initial: a })}
              />
            )}
            {view === "subjects" && (
              <SubjectsView
                state={state}
                global={global}
                onNew={() => setSubjectModal({ initial: null })}
                onEdit={(s) => setSubjectModal({ initial: s })}
                onArchive={(id) => store.updateSubject(id, { archived: true })}
                onUnarchive={(id) => store.updateSubject(id, { archived: false })}
                onDelete={store.deleteSubject}
                onOpenNotes={(id) => setNotesSubjectId(id)}
              />
            )}
          </div>
        </div>
      </div>

      {subjectModal && (
        <SubjectModal
          initial={subjectModal.initial}
          onSave={(s) => s.id ? store.updateSubject(s.id, s) : store.addSubject(s)}
          onClose={() => setSubjectModal(null)}
          onDelete={store.deleteSubject}
        />
      )}
      {assessmentModal && (
        <AssessmentModal
          initial={assessmentModal.initial}
          subjects={activeSubjects}
          defaultSubjectId={assessmentModal.defaultSubjectId}
          onSave={(a) => a.id ? store.updateAssessment(a.id, a) : store.addAssessment(a)}
          onClose={() => setAssessmentModal(null)}
          onDelete={store.deleteAssessment}
        />
      )}
      {notesSubject && (
        <NotesDrawer
          subject={notesSubject}
          assessments={state.assessments}
          onClose={() => setNotesSubjectId(null)}
          onSaveSubject={store.updateSubject}
          onOpenAssessment={(a) => { setAssessmentModal({ initial: a }); }}
        />
      )}
      {importOpen && (
        <ImportExportModal
          state={state}
          onImport={(data) => store.importData(data)}
          onClose={() => setImportOpen(false)}
        />
      )}
      <CommandPalette open={cmdkOpen} onClose={() => setCmdkOpen(false)} commands={commands} />
      <TweaksPanelWrapped t={t} setTweak={setTweak} />
    </>
  );
};

// ── Onboarding (empty state) ───────────────────────────────────
function Onboarding({ onAddFirst, onLoadSample }) {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <div className="empty">
        <div className="empty-card">
          <div className="glyph"><Icon name="sparkle" size={28} /></div>
          <h1 style={{ textWrap: "balance" }}>Welcome to your command centre.</h1>
          <p style={{ textWrap: "pretty" }}>
            Track assessments, marks, weights, and goals across every subject you study.
            Start by adding your first subject — your dashboard generates itself from there.
          </p>
          <div className="empty-actions">
            <button className="btn primary" onClick={onAddFirst} style={{ height: 40, padding: "0 18px", fontSize: "var(--text-sm)" }}>
              <Icon name="plus" /> Add your first subject
            </button>
            <button className="btn" onClick={onLoadSample} style={{ height: 40, padding: "0 16px", fontSize: "var(--text-sm)" }}>
              <Icon name="sparkle" size={12} /> Try with HSC sample kit
            </button>
          </div>
          <div className="muted" style={{ marginTop: 28, fontSize: "var(--text-xs)" }}>
            Everything stays on this device. No login, no internet needed.
          </div>
        </div>
      </div>
    </div>
  );
}
window.Onboarding = Onboarding;

// ── Topbar ─────────────────────────────────────────────────────
function Topbar({ streak, theme, onCmdK, onToggleTheme, onNewAssessment }) {
  return (
    <div className="topbar">
      <div className="brand">
        <div className="brand-mark">▰</div>
        <span>Compass</span>
      </div>
      <button className="searchbar" onClick={onCmdK}>
        <Icon name="search" size={14} />
        <span style={{ flex: 1, textAlign: "left" }}>Search or jump to…</span>
        <span className="kbd">⌘K</span>
      </button>
      <div className="spacer" />
      {streak?.count > 0 && (
        <div className="tag tt" data-tt={`${streak.count}-day streak`} style={{ color: "var(--warning)", borderColor: "color-mix(in oklch, var(--warning) 30%, var(--border))", background: "color-mix(in oklch, var(--warning) 8%, transparent)" }}>
          <Icon name="flame" size={12} /> {streak.count}
        </div>
      )}
      <button className="btn icon ghost tt" data-tt={theme === "dark" ? "Light mode" : "Dark mode"} onClick={onToggleTheme}>
        <Icon name={theme === "dark" ? "sun" : "moon"} />
      </button>
      <button className="btn primary" onClick={onNewAssessment}>
        <Icon name="plus" /> New assessment
      </button>
    </div>
  );
}
window.Topbar = Topbar;

// ── Sidenav ────────────────────────────────────────────────────
function Sidenav({ view, setView, subjects, archivedCount, assessments, onNewSubject, onEditSubject, onOpenSubjectNotes, onReorder, onImport }) {
  const [dragId, setDragId] = React.useState(null);
  const onDragStart = (id) => (e) => { setDragId(id); e.dataTransfer.effectAllowed = "move"; };
  const onDragOver = (id) => (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; };
  const onDrop = (id) => (e) => {
    e.preventDefault();
    if (!dragId || dragId === id) return;
    const ids = subjects.map(s => s.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(id);
    ids.splice(from, 1);
    ids.splice(to, 0, dragId);
    onReorder(ids);
    setDragId(null);
  };

  return (
    <nav className="sidenav">
      <button className={"nav-item" + (view === "dashboard" ? " active" : "")} onClick={() => setView("dashboard")}>
        <Icon name="grid" size={14} /> Dashboard
        <span className="right kbd">G</span>
      </button>
      <button className={"nav-item" + (view === "assessments" ? " active" : "")} onClick={() => setView("assessments")}>
        <Icon name="list" size={14} /> Assessments
        <span className="right faint mono" style={{ fontSize: 10 }}>{assessments.length}</span>
      </button>
      <button className={"nav-item" + (view === "subjects" ? " active" : "")} onClick={() => setView("subjects")}>
        <Icon name="book" size={14} /> Subjects
        <span className="right faint mono" style={{ fontSize: 10 }}>{subjects.length}{archivedCount ? `+${archivedCount}` : ""}</span>
      </button>

      <div className="nav-section row" style={{ justifyContent: "space-between" }}>
        <span>My subjects</span>
        <button className="btn icon ghost sm tt" data-tt="Add subject" onClick={onNewSubject}><Icon name="plus" size={11} /></button>
      </div>
      {subjects.length === 0 && <div className="faint" style={{ padding: "4px 8px", fontSize: "var(--text-xs)" }}>None yet</div>}
      {subjects.map(s => {
        const count = assessments.filter(a => a.subjectId === s.id && a.marks == null).length;
        return (
          <div key={s.id}
               className={"nav-subject" + (dragId === s.id ? " dragging" : "")}
               draggable
               onDragStart={onDragStart(s.id)}
               onDragOver={onDragOver(s.id)}
               onDrop={onDrop(s.id)}
               onClick={() => onOpenSubjectNotes(s.id)}>
            <span className="dot" style={{ background: colorHex(s.color) }} />
            <span className="name">{s.name}</span>
            {count > 0 && <span className="count">{count}</span>}
          </div>
        );
      })}

      <div className="nav-section">Data</div>
      <button className="nav-item" onClick={onImport}><Icon name="upload" size={14} /> Import / export</button>
    </nav>
  );
}
window.Sidenav = Sidenav;

// ── Dashboard ───────────────────────────────────────────────────
function Dashboard({ state, global, cardStyle, heroOrder, onNewSubject, onNewAssessment, onEditSubject, onOpenSubjectNotes, onArchiveSubject, onReorder, onOpenAssessment }) {
  const subjects = state.subjects.filter(s => !s.archived).sort((a, b) => (a.order || 0) - (b.order || 0));
  const accent = "oklch(0.58 0.18 280)";

  const heroSlots = {
    weighted: <HeroWeighted global={global} />,
    graph: <HeroGraph global={global} subjects={subjects} accentHex={accent} />,
    priority: <HeroPriority global={global} subjects={subjects} onOpenAssessment={onOpenAssessment} />,
    timeline: <HeroTimeline global={global} subjects={subjects} onOpenAssessment={onOpenAssessment} />,
    goals: <HeroGoals global={global} />,
  };

  const [dragId, setDragId] = React.useState(null);

  return (
    <>
      <div className="page-h">
        <div>
          <h1>Dashboard</h1>
          <div className="sub">
            {state.assessments.length} assessment{state.assessments.length !== 1 ? "s" : ""} across {subjects.length} subject{subjects.length !== 1 ? "s" : ""}
            {global.aggregate != null && <> · <span className="bold">{global.aggregate.toFixed(1)}% weighted avg</span></>}
          </div>
        </div>
        <div className="actions">
          <button className="btn" onClick={onNewSubject}><Icon name="plus" size={12} /> Subject</button>
          <button className="btn primary" onClick={onNewAssessment}><Icon name="plus" size={12} /> Assessment</button>
        </div>
      </div>

      {/* hero row */}
      <div className="hero-grid">
        {heroOrder.map(k => <React.Fragment key={k}>{heroSlots[k]}</React.Fragment>)}
      </div>

      {/* subjects */}
      <section>
        <div className="sec-h">
          <div>
            <h2>Subjects</h2>
            <div className="sub">Drag to reorder · click for notes & assessments</div>
          </div>
        </div>
        <div className="subj-grid">
          {global.perSubject.map(p => (
            <SubjectCard
              key={p.subject.id}
              summary={p}
              variant={cardStyle}
              dragging={dragId === p.subject.id}
              onDragStart={(e) => { setDragId(p.subject.id); e.dataTransfer.effectAllowed = "move"; }}
              onDragOver={(e) => { e.preventDefault(); }}
              onDrop={(e) => {
                e.preventDefault();
                if (!dragId || dragId === p.subject.id) return;
                const ids = global.perSubject.map(x => x.subject.id);
                const from = ids.indexOf(dragId);
                const to = ids.indexOf(p.subject.id);
                ids.splice(from, 1); ids.splice(to, 0, dragId);
                onReorder(ids);
                setDragId(null);
              }}
              onOpen={() => onOpenSubjectNotes(p.subject.id)}
              onEdit={() => onEditSubject(p.subject)}
              onNotes={() => onOpenSubjectNotes(p.subject.id)}
              onArchive={() => { if (confirm(`Archive "${p.subject.name}"?`)) onArchiveSubject(p.subject.id); }}
            />
          ))}
        </div>
      </section>
    </>
  );
}
window.Dashboard = Dashboard;

// ── Assessments table ──────────────────────────────────────────
function AssessmentsView({ state, onNew, onEdit }) {
  const [filterSubject, setFilterSubject] = React.useState("all");
  const [filterStatus, setFilterStatus] = React.useState("all");
  const [filterMarked, setFilterMarked] = React.useState("all");
  const [search, setSearch] = React.useState("");
  const [sortBy, setSortBy] = React.useState("dueDate");
  const [sortDir, setSortDir] = React.useState("asc");

  const items = React.useMemo(() => {
    let xs = state.assessments.map(a => ({ ...a, _status: statusOf(a), _subj: state.subjects.find(s => s.id === a.subjectId) })).filter(x => x._subj && !x._subj.archived);
    if (filterSubject !== "all") xs = xs.filter(x => x.subjectId === filterSubject);
    if (filterStatus !== "all") xs = xs.filter(x => x._status === filterStatus);
    if (filterMarked === "marked") xs = xs.filter(x => x.marks != null);
    if (filterMarked === "unmarked") xs = xs.filter(x => x.marks == null);
    if (search.trim()) {
      const q = search.toLowerCase();
      xs = xs.filter(x => x.name.toLowerCase().includes(q) || x._subj.name.toLowerCase().includes(q));
    }
    xs.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "dueDate") cmp = (a.dueDate || "").localeCompare(b.dueDate || "");
      else if (sortBy === "subject") cmp = a._subj.name.localeCompare(b._subj.name);
      else if (sortBy === "name") cmp = a.name.localeCompare(b.name);
      else if (sortBy === "weight") cmp = a.weight - b.weight;
      else if (sortBy === "pct") {
        const ap = a.marks != null ? (a.marks / a.maxMarks) * 100 : -1;
        const bp = b.marks != null ? (b.marks / b.maxMarks) * 100 : -1;
        cmp = ap - bp;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
    return xs;
  }, [state.assessments, state.subjects, filterSubject, filterStatus, filterMarked, search, sortBy, sortDir]);

  const setSort = (key) => {
    if (sortBy === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortBy(key); setSortDir("asc"); }
  };

  const SortH = ({ k, children }) => (
    <th onClick={() => setSort(k)} style={{ cursor: "default" }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
        {children}
        {sortBy === k && <span style={{ opacity: 0.6 }}>{sortDir === "asc" ? "↑" : "↓"}</span>}
      </span>
    </th>
  );

  return (
    <>
      <div className="page-h">
        <div>
          <h1>Assessments</h1>
          <div className="sub">{items.length} shown · {state.assessments.length} total</div>
        </div>
        <div className="actions">
          <button className="btn primary" onClick={() => onNew()}><Icon name="plus" size={12} /> New assessment</button>
        </div>
      </div>

      {/* filters */}
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <div className="row" style={{ flex: 1, minWidth: 220, gap: 8, background: "var(--bg-elev)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "0 10px", height: "var(--row-h)" }}>
          <Icon name="search" size={14} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search assessments…" style={{ flex: 1, border: 0, outline: 0, background: "transparent", color: "var(--fg)", height: "100%", fontSize: "var(--text-sm)" }} />
        </div>
        <select className="field" style={{ width: 160 }} value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}>
          <option value="all">All subjects</option>
          {state.subjects.filter(s => !s.archived).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="field" style={{ width: 140 }} value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="all">Any status</option>
          <option value="overdue">Overdue</option>
          <option value="due">Due soon</option>
          <option value="upcoming">Upcoming</option>
          <option value="marked">Marked</option>
        </select>
        <div className="seg">
          <button className={filterMarked === "all" ? "active" : ""} onClick={() => setFilterMarked("all")}>All</button>
          <button className={filterMarked === "marked" ? "active" : ""} onClick={() => setFilterMarked("marked")}>Marked</button>
          <button className={filterMarked === "unmarked" ? "active" : ""} onClick={() => setFilterMarked("unmarked")}>Unmarked</button>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {items.length === 0 ? (
          <div style={{ padding: "var(--pad-7)", textAlign: "center" }}>
            <div className="muted" style={{ marginBottom: 14, fontSize: "var(--text-sm)" }}>No assessments match your filters</div>
            <button className="btn primary" onClick={() => onNew()}><Icon name="plus" size={12} /> Add an assessment</button>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 30 }}></th>
                <SortH k="name">Assessment</SortH>
                <SortH k="subject">Subject</SortH>
                <SortH k="dueDate">Due</SortH>
                <SortH k="weight">Weight</SortH>
                <SortH k="pct">Mark</SortH>
                <th>Status</th>
                <th style={{ width: 40 }}></th>
              </tr>
            </thead>
            <tbody>
              {items.map(a => {
                const pct = a.marks != null ? (a.marks / a.maxMarks) * 100 : null;
                const contrib = pct != null ? (pct / 100) * a.weight : null;
                return (
                  <tr key={a.id} className="row" onClick={() => onEdit(a)}>
                    <td><span className="dot" style={{ background: colorHex(a._subj.color) }} /></td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{a.name}</div>
                      {a.notes && <div className="muted" style={{ fontSize: "var(--text-xs)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 260 }}>{a.notes}</div>}
                    </td>
                    <td><span className="muted">{a._subj.name}</span></td>
                    <td>
                      <div style={{ fontSize: "var(--text-sm)" }}>{fmtDate(a.dueDate)}</div>
                      <div className="faint" style={{ fontSize: 10 }}>{relativeDate(a.dueDate)}</div>
                    </td>
                    <td className="num">{a.weight}%</td>
                    <td className="num">
                      {pct != null ? (
                        <div>
                          <div className="bold">{a.marks}/{a.maxMarks}</div>
                          <div className="faint" style={{ fontSize: 10 }}>{pct.toFixed(1)}% · {contrib.toFixed(1)} pts</div>
                        </div>
                      ) : (
                        <span className="faint">—</span>
                      )}
                    </td>
                    <td><span className={"status " + a._status}>{a._status}</span></td>
                    <td>
                      <button className="btn icon ghost sm hover-actions" onClick={(e) => { e.stopPropagation(); onEdit(a); }}><Icon name="edit" size={11} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
window.AssessmentsView = AssessmentsView;

// ── Subjects view ──────────────────────────────────────────────
function SubjectsView({ state, global, onNew, onEdit, onArchive, onUnarchive, onDelete, onOpenNotes }) {
  const active = state.subjects.filter(s => !s.archived);
  const archived = state.subjects.filter(s => s.archived);
  return (
    <>
      <div className="page-h">
        <div>
          <h1>Subjects</h1>
          <div className="sub">{active.length} active · {archived.length} archived</div>
        </div>
        <div className="actions">
          <button className="btn primary" onClick={onNew}><Icon name="plus" size={12} /> New subject</button>
        </div>
      </div>

      <section>
        <div className="sec-h"><h2>Active</h2></div>
        <div className="col" style={{ gap: 0 }}>
          {active.map(s => {
            const sum = computeSubject(s, state.assessments);
            return (
              <div key={s.id} className="row" style={{ gap: 14, padding: "14px 0", borderTop: "1px solid var(--border)" }}>
                <span style={{ width: 12, height: 36, borderRadius: 3, background: colorHex(s.color) }} />
                <div style={{ flex: 1 }}>
                  <div className="row" style={{ gap: 8 }}>
                    <span style={{ fontSize: "var(--text-md)", fontWeight: 600, letterSpacing: "-0.01em" }}>{s.name}</span>
                    <span className="tag mono">{s.code}</span>
                  </div>
                  <div className="muted" style={{ fontSize: "var(--text-xs)" }}>
                    goal {s.goal}% · {sum.completedCount}/{sum.totalCount} marked · {sum.completedWeight}% of weight done
                  </div>
                </div>
                <div className="mono tnum" style={{ fontSize: "var(--text-lg)", fontWeight: 500, minWidth: 70, textAlign: "right" }}>
                  {sum.currentWeighted != null ? sum.currentWeighted.toFixed(1) + "%" : "—"}
                </div>
                <div className="row hover-actions" style={{ gap: 4 }}>
                  <button className="btn icon ghost sm tt" data-tt="Notes" onClick={() => onOpenNotes(s.id)}><Icon name="notes" size={11} /></button>
                  <button className="btn icon ghost sm tt" data-tt="Edit" onClick={() => onEdit(s)}><Icon name="edit" size={11} /></button>
                  <button className="btn icon ghost sm tt" data-tt="Archive" onClick={() => { if (confirm(`Archive "${s.name}"?`)) onArchive(s.id); }}><Icon name="archive" size={11} /></button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {archived.length > 0 && (
        <section>
          <div className="sec-h"><h2>Archived</h2></div>
          <div className="col" style={{ gap: 0 }}>
            {archived.map(s => (
              <div key={s.id} className="row" style={{ gap: 14, padding: "10px 0", borderTop: "1px solid var(--border)", opacity: 0.65 }}>
                <span className="dot" style={{ background: colorHex(s.color) }} />
                <div style={{ flex: 1 }}>{s.name} <span className="faint mono" style={{ fontSize: "var(--text-xs)" }}>{s.code}</span></div>
                <button className="btn sm" onClick={() => onUnarchive(s.id)}>Restore</button>
                <button className="btn sm danger" onClick={() => { if (confirm(`Permanently delete "${s.name}" and its assessments?`)) onDelete(s.id); }}>Delete</button>
              </div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
window.SubjectsView = SubjectsView;

// ── Tweaks panel ───────────────────────────────────────────────
function TweaksPanelWrapped({ t, setTweak }) {
  return (
    <TweaksPanel>
      <TweakSection label="Appearance" />
      <TweakRadio label="Theme" value={t.theme} options={["light", "dark"]} onChange={(v) => setTweak("theme", v)} />
      <TweakRadio label="Density" value={t.density} options={["tight", "comfortable", "airy"]} onChange={(v) => setTweak("density", v)} />
      <TweakColor label="Accent" value={t.accent} options={ACCENT_OPTIONS.map(o => o.hex)}
        onChange={(v) => setTweak("accent", v)} />
      <TweakSelect label="Font pairing" value={t.fontPair}
        options={[
          { label: "Geist (default)", value: "geist" },
          { label: "Serif display + Geist", value: "serif" },
          { label: "IBM Plex (academic)", value: "plex" },
          { label: "Mono everywhere", value: "mono" },
        ]}
        onChange={(v) => setTweak("fontPair", v)} />

      <TweakSection label="Subject card" />
      <TweakSelect label="Card style" value={t.cardStyle}
        options={[
          { label: "Side rail + bar", value: "rail" },
          { label: "Filled colour block", value: "filled" },
          { label: "Monospace dossier", value: "mono" },
          { label: "Ring + metric", value: "ring" },
        ]}
        onChange={(v) => setTweak("cardStyle", v)} />

      <TweakSection label="Dashboard layout" />
      <HeroReorder value={t.heroOrder} onChange={(v) => setTweak("heroOrder", v)} />

      <TweakSection label="Sample data" />
      <SampleControls />
    </TweaksPanel>
  );
}

// custom: hero order (drag to reorder)
function HeroReorder({ value, onChange }) {
  const [drag, setDrag] = React.useState(null);
  const labels = { weighted: "Weighted average", graph: "Performance graph", priority: "Focus next", timeline: "Timeline", goals: "Goal vs. actual" };
  return (
    <div className="twk-row">
      <div className="twk-lbl"><span>Hero widget order</span></div>
      <div className="col" style={{ gap: 4, marginTop: 4 }}>
        {value.map((k, i) => (
          <div key={k}
               draggable
               onDragStart={() => setDrag(k)}
               onDragOver={(e) => e.preventDefault()}
               onDrop={() => {
                 if (!drag || drag === k) return;
                 const next = [...value];
                 const from = next.indexOf(drag), to = next.indexOf(k);
                 next.splice(from, 1); next.splice(to, 0, drag);
                 onChange(next);
                 setDrag(null);
               }}
               className="row"
               style={{ gap: 6, padding: "4px 8px", background: "rgba(0,0,0,.04)", borderRadius: 6, fontSize: 11, cursor: "grab" }}>
            <span style={{ opacity: 0.5, fontFamily: "monospace" }}>::</span>
            <span style={{ flex: 1 }}>{labels[k]}</span>
            <span style={{ opacity: 0.5, fontFamily: "monospace" }}>{i + 1}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SampleControls() {
  // Inline — uses parent's loadSampleKit/clearAll via a small bridge using window event
  return (
    <div className="col" style={{ gap: 6, marginTop: 4 }}>
      <button className="twk-field" style={{ height: 28, padding: 6, fontSize: 11, cursor: "default" }}
        onClick={() => window.dispatchEvent(new CustomEvent("compass:loadSample"))}>
        Load HSC sample subjects
      </button>
      <button className="twk-field" style={{ height: 28, padding: 6, fontSize: 11, cursor: "default", color: "var(--danger, #b00)" }}
        onClick={() => { if (confirm("Delete ALL subjects and assessments?")) window.dispatchEvent(new CustomEvent("compass:clearAll")); }}>
        Clear all data
      </button>
    </div>
  );
}

window.App = App;
