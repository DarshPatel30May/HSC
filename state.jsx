// state.jsx — data model, localStorage, computed helpers
// Exports to window: useStore, computeSubject, computeGlobal, SAMPLE_KIT, ICONS, fmtDate, etc.

const STORAGE_KEY = "darsh.acc.v1";

const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const DEFAULT_SETTINGS = {
  theme: "light",
  accent: "iris",
  density: "comfortable",
  cardStyle: "rail",
  fontPair: "geist",
  heroOrder: ["weighted", "graph", "priority", "timeline", "goals"],
  lastView: "dashboard",
  streak: { count: 0, lastDate: null },
};

const SUBJECT_COLORS = [
  { id: "iris",     hex: "oklch(0.58 0.18 280)" },
  { id: "sky",      hex: "oklch(0.65 0.14 230)" },
  { id: "emerald",  hex: "oklch(0.62 0.14 155)" },
  { id: "amber",    hex: "oklch(0.74 0.14 70)"  },
  { id: "rose",     hex: "oklch(0.65 0.18 15)"  },
  { id: "magenta",  hex: "oklch(0.62 0.18 330)" },
  { id: "teal",     hex: "oklch(0.62 0.10 195)" },
  { id: "slate",    hex: "oklch(0.55 0.02 270)" },
];

// Accent stored as hex so it round-trips through TweakColor's swatch picker
const ACCENT_OPTIONS = [
  { id: "iris",     name: "Iris",     hex: "#6856FF" },
  { id: "blue",     name: "Blue",     hex: "#2563EB" },
  { id: "emerald",  name: "Emerald",  hex: "#10B981" },
  { id: "amber",    name: "Amber",    hex: "#E59500" },
  { id: "rose",     name: "Rose",     hex: "#E11D48" },
  { id: "graphite", name: "Graphite", hex: "#475569" },
];

const SAMPLE_KIT = {
  name: "Year 12 / HSC sample kit",
  subjects: [
    { name: "English Advanced", color: "amber",   goal: 88, code: "ENG" },
    { name: "Mathematics Ext 1", color: "iris",   goal: 92, code: "MX1" },
    { name: "Physics",           color: "sky",    goal: 85, code: "PHY" },
    { name: "Economics",         color: "emerald",goal: 90, code: "ECO" },
    { name: "Business Studies",  color: "rose",   goal: 87, code: "BUS" },
  ],
  // assessments seeded relative to today
  assessmentsFor: (subjects) => {
    const today = new Date();
    const d = (offset) => {
      const dt = new Date(today);
      dt.setDate(today.getDate() + offset);
      return dt.toISOString().slice(0, 10);
    };
    const find = (n) => subjects.find((s) => s.name === n)?.id;
    return [
      // English Advanced
      { subjectId: find("English Advanced"), name: "Module A Essay", weight: 20, dueDate: d(-45), marks: 17, maxMarks: 20, status: "marked", notes: "" },
      { subjectId: find("English Advanced"), name: "Common Module Trial", weight: 25, dueDate: d(-18), marks: 21, maxMarks: 25, status: "marked", notes: "" },
      { subjectId: find("English Advanced"), name: "Module B Comparative", weight: 30, dueDate: d(7), marks: null, maxMarks: 30, status: "upcoming", notes: "" },
      { subjectId: find("English Advanced"), name: "HSC Trial Paper", weight: 25, dueDate: d(35), marks: null, maxMarks: 25, status: "upcoming", notes: "" },
      // Maths Ext 1
      { subjectId: find("Mathematics Ext 1"), name: "Polynomials Test", weight: 15, dueDate: d(-32), marks: 28, maxMarks: 30, status: "marked", notes: "" },
      { subjectId: find("Mathematics Ext 1"), name: "Trig + Calculus", weight: 20, dueDate: d(-12), marks: 38, maxMarks: 40, status: "marked", notes: "" },
      { subjectId: find("Mathematics Ext 1"), name: "Vectors Quiz", weight: 10, dueDate: d(-3), marks: 9, maxMarks: 10, status: "marked", notes: "" },
      { subjectId: find("Mathematics Ext 1"), name: "Combinatorics Test", weight: 20, dueDate: d(4), marks: null, maxMarks: 25, status: "upcoming", notes: "" },
      { subjectId: find("Mathematics Ext 1"), name: "HSC Trial", weight: 35, dueDate: d(28), marks: null, maxMarks: 70, status: "upcoming", notes: "" },
      // Physics
      { subjectId: find("Physics"), name: "Module 5 Test", weight: 20, dueDate: d(-40), marks: 32, maxMarks: 40, status: "marked", notes: "" },
      { subjectId: find("Physics"), name: "Depth Study Report", weight: 15, dueDate: d(-22), marks: 13, maxMarks: 15, status: "marked", notes: "" },
      { subjectId: find("Physics"), name: "Module 7 Quiz", weight: 10, dueDate: d(-6), marks: null, maxMarks: 10, status: "due", notes: "Marked, awaiting return" },
      { subjectId: find("Physics"), name: "Module 8 Practical", weight: 25, dueDate: d(11), marks: null, maxMarks: 25, status: "upcoming", notes: "" },
      { subjectId: find("Physics"), name: "HSC Trial", weight: 30, dueDate: d(31), marks: null, maxMarks: 100, status: "upcoming", notes: "" },
      // Economics
      { subjectId: find("Economics"), name: "Topic 1 Essay", weight: 20, dueDate: d(-36), marks: 18, maxMarks: 20, status: "marked", notes: "" },
      { subjectId: find("Economics"), name: "Half-Yearly", weight: 30, dueDate: d(-8), marks: 27, maxMarks: 30, status: "marked", notes: "" },
      { subjectId: find("Economics"), name: "Research Task", weight: 20, dueDate: d(2), marks: null, maxMarks: 20, status: "upcoming", notes: "" },
      { subjectId: find("Economics"), name: "HSC Trial", weight: 30, dueDate: d(40), marks: null, maxMarks: 100, status: "upcoming", notes: "" },
      // Business
      { subjectId: find("Business Studies"), name: "Operations Case Study", weight: 20, dueDate: d(-50), marks: 16, maxMarks: 20, status: "marked", notes: "" },
      { subjectId: find("Business Studies"), name: "Finance Test", weight: 15, dueDate: d(-25), marks: 12, maxMarks: 15, status: "marked", notes: "" },
      { subjectId: find("Business Studies"), name: "HR Report", weight: 25, dueDate: d(-1), marks: null, maxMarks: 25, status: "due", notes: "Submitted yesterday" },
      { subjectId: find("Business Studies"), name: "Marketing Plan", weight: 15, dueDate: d(14), marks: null, maxMarks: 15, status: "upcoming", notes: "" },
      { subjectId: find("Business Studies"), name: "HSC Trial", weight: 25, dueDate: d(38), marks: null, maxMarks: 100, status: "upcoming", notes: "" },
    ];
  },
};

// ── default state ──
const emptyState = () => ({
  subjects: [],
  assessments: [],
  settings: { ...DEFAULT_SETTINGS },
});

const loadState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    return {
      subjects: parsed.subjects || [],
      assessments: parsed.assessments || [],
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
    };
  } catch (e) {
    console.warn("loadState failed", e);
    return emptyState();
  }
};

const saveState = (state) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn("saveState failed", e);
  }
};

// ── hook ──
function useStore() {
  const [state, setState] = React.useState(loadState);
  React.useEffect(() => { saveState(state); }, [state]);

  // tick streak when user is active
  React.useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = (() => {
      const d = new Date(); d.setDate(d.getDate() - 1);
      return d.toISOString().slice(0, 10);
    })();
    setState((s) => {
      const last = s.settings.streak?.lastDate;
      if (last === today) return s;
      const count = (last === yesterday) ? (s.settings.streak?.count || 0) + 1 : 1;
      return {
        ...s,
        settings: { ...s.settings, streak: { count, lastDate: today } },
      };
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const api = React.useMemo(() => ({
    state,
    // subjects
    addSubject: (subj) => {
      const s = {
        id: uid(),
        name: subj.name,
        color: subj.color || "iris",
        goal: subj.goal ?? 85,
        code: subj.code || subj.name.slice(0, 3).toUpperCase(),
        archived: false,
        notes: subj.notes || "",
        order: Date.now(),
        createdAt: new Date().toISOString(),
      };
      setState((p) => ({ ...p, subjects: [...p.subjects, s] }));
      return s;
    },
    updateSubject: (id, patch) => {
      setState((p) => ({
        ...p,
        subjects: p.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
    },
    deleteSubject: (id) => {
      setState((p) => ({
        ...p,
        subjects: p.subjects.filter((s) => s.id !== id),
        assessments: p.assessments.filter((a) => a.subjectId !== id),
      }));
    },
    reorderSubjects: (ids) => {
      setState((p) => {
        const map = Object.fromEntries(p.subjects.map((s) => [s.id, s]));
        return { ...p, subjects: ids.map((id, i) => ({ ...map[id], order: i })) };
      });
    },
    // assessments
    addAssessment: (a) => {
      const item = {
        id: uid(),
        subjectId: a.subjectId,
        name: a.name,
        weight: Number(a.weight) || 0,
        dueDate: a.dueDate,
        marks: a.marks === "" || a.marks == null ? null : Number(a.marks),
        maxMarks: Number(a.maxMarks) || 100,
        status: a.status || "upcoming",
        notes: a.notes || "",
        createdAt: new Date().toISOString(),
      };
      setState((p) => ({ ...p, assessments: [...p.assessments, item] }));
      return item;
    },
    updateAssessment: (id, patch) => {
      setState((p) => ({
        ...p,
        assessments: p.assessments.map((a) =>
          a.id === id ? { ...a, ...patch } : a
        ),
      }));
    },
    deleteAssessment: (id) => {
      setState((p) => ({ ...p, assessments: p.assessments.filter((a) => a.id !== id) }));
    },
    // settings
    setSetting: (key, value) => {
      setState((p) => ({ ...p, settings: { ...p.settings, [key]: value } }));
    },
    // bulk
    loadSampleKit: () => {
      const subjects = SAMPLE_KIT.subjects.map((s) => ({
        id: uid(),
        name: s.name,
        color: s.color,
        goal: s.goal,
        code: s.code,
        archived: false,
        notes: "",
        order: Date.now() + Math.random(),
        createdAt: new Date().toISOString(),
      }));
      const assessments = SAMPLE_KIT.assessmentsFor(subjects).map((a) => ({
        id: uid(),
        ...a,
        createdAt: new Date().toISOString(),
      }));
      setState((p) => ({ ...p, subjects, assessments }));
    },
    clearAll: () => {
      setState((p) => ({ ...p, subjects: [], assessments: [] }));
    },
    importData: (data) => {
      setState((p) => ({
        subjects: data.subjects || p.subjects,
        assessments: data.assessments || p.assessments,
        settings: { ...p.settings, ...(data.settings || {}) },
      }));
    },
  }), [state]);

  return api;
}

// ─── computed ──────────────────────────────────────────────────

const todayISO = () => new Date().toISOString().slice(0, 10);

function statusOf(a) {
  if (a.marks != null) return "marked";
  if (a.status === "done") return "done";
  if (!a.dueDate) return "upcoming";
  const t = todayISO();
  if (a.dueDate < t) return "overdue";
  // 'due' = due within 3 days
  const d = new Date(a.dueDate); const diff = (d - new Date(t)) / 86400000;
  if (diff <= 3) return "due";
  return "upcoming";
}

function computeSubject(subject, assessments) {
  const items = assessments.filter((a) => a.subjectId === subject.id);
  let completedWeight = 0;
  let weightedSum = 0;
  let remainingWeight = 0;
  let totalWeight = 0;
  const marked = [];
  const upcoming = [];

  items.forEach((a) => {
    totalWeight += a.weight;
    if (a.marks != null && a.maxMarks > 0) {
      const pct = (a.marks / a.maxMarks);
      completedWeight += a.weight;
      weightedSum += pct * a.weight;
      marked.push(a);
    } else {
      remainingWeight += a.weight;
      upcoming.push(a);
    }
  });

  const currentWeighted = completedWeight > 0 ? (weightedSum / completedWeight) * 100 : null;
  const weightedContribution = weightedSum * 100; // points out of 100 already accumulated, scaled by total weight
  const goal = subject.goal ?? 85;

  // target needed on remaining = (goal*totalWeight/100 - weightedSum*100) / remainingWeight  ... but cleanly:
  // weightedSum is in [0..1] * weight units. Score = (weightedSum + futurePct * remainingWeight/100) / totalWeight scaled… simpler:
  // current points (out of 100) = weightedSum*100 / totalWeight  (assumes totalWeight covers 100%)
  // To hit `goal`, we need: (weightedSum*100 + needed * remainingWeight) / totalWeight = goal
  //   => needed = (goal*totalWeight - weightedSum*100) / remainingWeight
  let targetNeeded = null;
  if (remainingWeight > 0 && totalWeight > 0) {
    targetNeeded = (goal * totalWeight - weightedSum * 100) / remainingWeight;
  }

  // projected = if every remaining was at current weighted %
  const projected = currentWeighted != null
    ? (weightedSum * 100 + (currentWeighted) * remainingWeight) / Math.max(totalWeight, 1)
    : null;

  return {
    subject,
    items,
    marked,
    upcoming,
    totalCount: items.length,
    completedCount: marked.length,
    upcomingCount: upcoming.length,
    completedWeight, remainingWeight, totalWeight,
    currentWeighted,           // 0..100, the average mark on completed work (weighted)
    weightedContribution,      // points so far out of `totalWeight` (already scaled to 100 if totalWeight=100)
    goal,
    targetNeeded,              // % needed on remaining work to hit goal
    projected,                 // projection if current performance continues
    hitGoal: currentWeighted != null && completedWeight === totalWeight && currentWeighted >= goal,
  };
}

function computeGlobal(state) {
  const { subjects, assessments } = state;
  const perSubject = subjects.filter((s) => !s.archived).map((s) => computeSubject(s, assessments));

  // weighted aggregate (mean weighted mark across subjects, weighted by their totalWeight when present, else equal)
  const withWork = perSubject.filter((p) => p.currentWeighted != null);
  const aggregate = withWork.length
    ? withWork.reduce((acc, p) => acc + p.currentWeighted, 0) / withWork.length
    : null;

  // ATAR-style estimate (very rough): map aggregate %→ATAR scale via a soft curve
  // 95% → 99.4, 90% → 96, 85% → 91, 80% → 84, 75% → 76, 70% → 67, 60% → 50, 50% → 35
  function atarFromPct(p) {
    if (p == null) return null;
    const anchors = [[50, 35], [60, 50], [70, 67], [75, 76], [80, 84], [85, 91], [88, 94], [90, 96], [92, 97.5], [95, 99.4], [98, 99.85], [100, 99.95]];
    for (let i = 0; i < anchors.length - 1; i++) {
      const [x1, y1] = anchors[i], [x2, y2] = anchors[i + 1];
      if (p >= x1 && p <= x2) {
        const t = (p - x1) / (x2 - x1);
        return y1 + (y2 - y1) * t;
      }
    }
    return p < 50 ? Math.max(20, p * 0.7) : 99.95;
  }
  const atar = atarFromPct(aggregate);

  // priority: overdue, then due, then upcoming high-weight
  const priorityList = assessments
    .map((a) => ({ a, s: statusOf(a), subj: subjects.find((s) => s.id === a.subjectId) }))
    .filter((x) => x.subj && !x.subj.archived && x.a.marks == null)
    .map((x) => {
      let score = 0;
      if (x.s === "overdue") score += 1000;
      else if (x.s === "due") score += 500;
      const days = x.a.dueDate ? Math.max(0, (new Date(x.a.dueDate) - new Date(todayISO())) / 86400000) : 99;
      score += Math.max(0, 60 - days) * 4;
      score += (x.a.weight || 0) * 2;
      // boost subjects further from goal
      const sc = perSubject.find((p) => p.subject.id === x.a.subjectId);
      if (sc && sc.currentWeighted != null && sc.currentWeighted < (sc.goal || 85)) {
        score += (sc.goal - sc.currentWeighted) * 1.5;
      }
      return { ...x, score };
    })
    .sort((a, b) => b.score - a.score);

  // timeline: next 6 weeks of upcoming
  const upcoming = assessments
    .filter((a) => a.marks == null && a.dueDate)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  // performance series: by-date marks
  const series = assessments
    .filter((a) => a.marks != null && a.dueDate)
    .map((a) => ({
      date: a.dueDate,
      pct: (a.marks / a.maxMarks) * 100,
      subjectId: a.subjectId,
      name: a.name,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return { perSubject, aggregate, atar, priorityList, upcoming, series };
}

// ─── helpers ────────────────────────────────────────────────────

function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}
function fmtDateLong(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
}
function relativeDate(iso) {
  if (!iso) return "—";
  const today = new Date(todayISO());
  const d = new Date(iso);
  const days = Math.round((d - today) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  if (days > 0 && days < 7) return `In ${days} days`;
  if (days < 0 && days > -7) return `${-days} days ago`;
  if (days >= 7 && days < 14) return "Next week";
  if (days <= -7 && days > -14) return "Last week";
  return fmtDate(iso);
}

function colorHex(id) {
  return SUBJECT_COLORS.find((c) => c.id === id)?.hex || SUBJECT_COLORS[0].hex;
}

// expose
Object.assign(window, {
  useStore,
  computeSubject,
  computeGlobal,
  statusOf,
  SAMPLE_KIT,
  SUBJECT_COLORS,
  ACCENT_OPTIONS,
  fmtDate, fmtDateLong, relativeDate,
  colorHex,
  uid,
  todayISO,
});
