import { useState } from "react";

// ── Dummy data ────────────────────────────────────────────────────────────────

const WEEKLY_REPORTS = [
  {
    id: 1,
    week: "May 26 – May 30, 2026",
    submittedAt: "May 30, 2026",
    employeeCount: 8,
    avgMoodScore: 3.4,
    topThemes: ["Workload", "Communication gaps", "Deadline pressure"],
    flagged: true,
  },
  {
    id: 2,
    week: "May 19 – May 23, 2026",
    submittedAt: "May 23, 2026",
    employeeCount: 8,
    avgMoodScore: 4.1,
    topThemes: ["Team collaboration", "Recognition", "Process clarity"],
    flagged: false,
  },
  {
    id: 3,
    week: "May 12 – May 16, 2026",
    submittedAt: "May 16, 2026",
    employeeCount: 7,
    avgMoodScore: 3.8,
    topThemes: ["Onboarding friction", "Meeting overload"],
    flagged: false,
  },
];

const WEEKLY_SUMMARY = {
  headline: "Team morale dipped this week — workload concerns are rising.",
  insights: [
    "3 out of 8 employees flagged feeling overwhelmed by competing deadlines.",
    "Communication between engineering and design was cited as a pain point by 4 employees.",
    "Positive sentiment around recent team offsite (+2 mood pts avg).",
    "1 employee expressed interest in a role change conversation.",
  ],
  moodTrend: [3.2, 3.5, 3.8, 4.1, 3.4], // last 5 weeks
};

const ACTIONABLE_ITEMS = [
  {
    id: 1,
    priority: "high",
    category: "1-on-1",
    title: "Schedule check-in with Team.",
    description:
      "Alex flagged high stress levels for the second consecutive week. A personal check-in is recommended.",
    dueDate: "Jun 3, 2026",
    done: false,
  },
  {
    id: 2,
    priority: "high",
    category: "Team",
    title: "Address workload distribution in sprint planning",
    description:
      "Multiple engineers report uneven task allocation. Consider re-balancing the backlog before the next sprint.",
    dueDate: "Jun 2, 2026",
    done: false,
  },
  {
    id: 3,
    priority: "medium",
    category: "Process",
    title: "Set up a cross-team sync between Engineering & Design",
    description:
      "Communication friction was mentioned by 50 % of the team. A weekly 15-min sync may help.",
    dueDate: "Jun 6, 2026",
    done: false,
  },
  {
    id: 4,
    priority: "medium",
    category: "1-on-1",
    title: "Follow up on role-change interest from Jordan M.",
    description:
      "Jordan expressed interest in transitioning to a tech-lead track. Schedule a growth conversation.",
    dueDate: "Jun 10, 2026",
    done: false,
  },
  {
    id: 5,
    priority: "low",
    category: "Recognition",
    title: "Shout out the design team's work on the new onboarding flow",
    description:
      "Several teammates praised the recent redesign. Public recognition in the all-hands would reinforce morale.",
    dueDate: "Jun 5, 2026",
    done: true,
  },
];

// ── Sub-components ────────────────────────────────────────────────────────────

const PRIORITY_COLOR: Record<string, string> = {
  high: "#ef4444",
  medium: "#f59e0b",
  low: "#22c55e",
};

function MoodBar({ score }: { score: number }) {
  const pct = (score / 5) * 100;
  const color = score >= 4 ? "#22c55e" : score >= 3 ? "#f59e0b" : "#ef4444";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div
        style={{
          flex: 1,
          height: 6,
          borderRadius: 3,
          background: "#e5e4e7",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: color,
            borderRadius: 3,
            transition: "width 0.4s ease",
          }}
        />
      </div>
      <span style={{ fontSize: 12, fontWeight: 600, color, minWidth: 28 }}>
        {score.toFixed(1)}
      </span>
    </div>
  );
}

function MoodSparkline({ values }: { values: number[] }) {
  const W = 120,
    H = 36,
    pad = 4;
  const min = Math.min(...values) - 0.5;
  const max = Math.max(...values) + 0.5;
  const xs = values.map((_, i) => pad + (i / (values.length - 1)) * (W - pad * 2));
  const ys = values.map((v) => H - pad - ((v - min) / (max - min)) * (H - pad * 2));
  const d = xs.map((x, i) => `${i === 0 ? "M" : "L"}${x},${ys[i]}`).join(" ");
  return (
    <svg width={W} height={H} style={{ display: "block" }}>
      <polyline
        points={xs.map((x, i) => `${x},${ys[i]}`).join(" ")}
        fill="none"
        stroke="#7B4F2E"
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {xs.map((x, i) => (
        <circle key={i} cx={x} cy={ys[i]} r={3} fill="#7B4F2E" />
      ))}
      <path d={`${d} L${xs[xs.length - 1]},${H} L${xs[0]},${H} Z`} fill="#7B4F2E20" />
    </svg>
  );
}

// ── Main dashboard ────────────────────────────────────────────────────────────

export default function ManagerDashboard({ onClose }: { onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<"overview" | "reports" | "actions">(
    "overview"
  );
  const [actions, setActions] = useState(ACTIONABLE_ITEMS);
  const [expandedReport, setExpandedReport] = useState<number | null>(1);

  const toggleDone = (id: number) =>
    setActions((prev) =>
      prev.map((a) => (a.id === id ? { ...a, done: !a.done } : a))
    );

  const pendingCount = actions.filter((a) => !a.done).length;

  const tabs: { key: typeof activeTab; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "reports", label: "Weekly Reports" },
    { key: "actions", label: `Actions (${pendingCount})` },
  ];

  return (
    <div style={styles.overlay} className="page-enter">
      <div style={styles.monitorWrapper}>

        {/* Close button on bezel */}
        <button onClick={onClose} style={styles.closeBtn} title="Back to employee view">✕</button>

        {/* Monitor bezel */}
        <div style={styles.bezel}>
          <div style={styles.screen}>

            {/* Header */}
            <div style={{ borderBottom: "1px solid #e5e4e7" }}>
              <div style={styles.header}>
                <div style={{ textAlign: "center", width: "100%" }}>
                  <h1 style={styles.title}>Manager Dashboard</h1>
                  <p style={styles.subtitle}>Team pulse · Week of May 26, 2026</p>
                </div>
              </div>
            </div>

            {/* Body: sidebar + content */}
            <div style={styles.body}>
              {/* Vertical nav */}
              <nav style={styles.sidebar}>
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setActiveTab(t.key)}
                    style={{
                      ...styles.tab,
                      ...(activeTab === t.key ? styles.tabActive : {}),
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </nav>

              {/* Content */}
              <div style={styles.content}>
          {/* ── Overview ─────────────────────────────────────────── */}
          {activeTab === "overview" && (
            <div style={styles.grid2}>
              {/* Summary card */}
              <div style={{ ...styles.card, gridColumn: "1 / -1" }}>
                <div style={styles.cardHeader}>
                  <h2 style={styles.cardTitle}>This Week's Summary</h2>
                </div>
                <p style={styles.summaryHeadline}>{WEEKLY_SUMMARY.headline}</p>
                <ul style={styles.insightList}>
                  {WEEKLY_SUMMARY.insights.map((ins, i) => (
                    <li key={i} style={styles.insightItem}>
                      <span style={styles.bullet}>•</span> {ins}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Mood trend card */}
              <div style={styles.card}>
                <div style={styles.cardHeader}>
                  <h2 style={styles.cardTitle}>Mood Trend (5 wks)</h2>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 8 }}>
                  <MoodSparkline values={WEEKLY_SUMMARY.moodTrend} />
                  <div>
                    <div style={styles.bigNumber}>
                      {WEEKLY_SUMMARY.moodTrend[WEEKLY_SUMMARY.moodTrend.length - 1].toFixed(1)}
                      <span style={styles.outOf}>/5</span>
                    </div>
                    <div style={{ fontSize: 11, color: "#ef4444", marginTop: 2 }}>▼ 0.7 vs last week</div>
                  </div>
                </div>
              </div>

              {/* Quick stats card */}
              <div style={styles.card}>
                <div style={styles.cardHeader}>
                  <h2 style={styles.cardTitle}>Team Snapshot</h2>
                </div>
                <div style={styles.statGrid}>
                  <div style={styles.stat}>
                    <div style={styles.statValue}>8</div>
                    <div style={styles.statLabel}>Employees</div>
                  </div>
                  <div style={styles.stat}>
                    <div style={{ ...styles.statValue, color: "#ef4444" }}>3</div>
                    <div style={styles.statLabel}>Flagged</div>
                  </div>
                  <div style={styles.stat}>
                    <div style={{ ...styles.statValue, color: "#f59e0b" }}>
                      {pendingCount}
                    </div>
                    <div style={styles.statLabel}>Pending actions</div>
                  </div>
                  <div style={styles.stat}>
                    <div style={{ ...styles.statValue, color: "#22c55e" }}>3</div>
                    <div style={styles.statLabel}>Reports in</div>
                  </div>
                </div>
              </div>

              {/* Top themes card */}
              <div style={{ ...styles.card, gridColumn: "1 / -1" }}>
                <div style={styles.cardHeader}>
                  <h2 style={styles.cardTitle}>Top Themes This Week</h2>
                </div>
                <div style={styles.themeRow}>
                  {WEEKLY_REPORTS[0].topThemes.map((t) => (
                    <span key={t} style={styles.themePill}>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── Weekly Reports ───────────────────────────────────── */}
          {activeTab === "reports" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {WEEKLY_REPORTS.map((r) => (
                <div key={r.id} style={styles.card}>
                  <button
                    style={styles.reportToggle}
                    onClick={() =>
                      setExpandedReport(expandedReport === r.id ? null : r.id)
                    }
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
                      {r.flagged && <span title="Flagged" style={styles.flagDot} />}
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{r.week}</div>
                        <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
                          Submitted {r.submittedAt} · {r.employeeCount} responses
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 130 }}>
                        <MoodBar score={r.avgMoodScore} />
                      </div>
                      <span style={{ color: "#94a3b8", fontSize: 14 }}>
                        {expandedReport === r.id ? "▲" : "▼"}
                      </span>
                    </div>
                  </button>

                  {expandedReport === r.id && (
                    <div style={styles.reportDetail}>
                      <div style={{ marginBottom: 10 }}>
                        <span style={styles.label}>Top themes</span>
                        <div style={styles.themeRow}>
                          {r.topThemes.map((t) => (
                            <span key={t} style={styles.themePill}>
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button style={styles.actionBtn}>View full report</button>
                        <button style={styles.actionBtn}>Export PDF</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* ── Feedback ─────────────────────────────────────────── */}
          {/* ── Actions ──────────────────────────────────────────── */}
          {activeTab === "actions" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {["high", "medium", "low"].map((priority) => {
                const group = actions.filter((a) => a.priority === priority);
                if (!group.length) return null;
                return (
                  <div key={priority}>
                    <div style={styles.priorityLabel}>
                      <span
                        style={{
                          ...styles.priorityDot,
                          background: PRIORITY_COLOR[priority],
                        }}
                      />
                      {priority.charAt(0).toUpperCase() + priority.slice(1)} priority
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {group.map((a) => (
                        <div
                          key={a.id}
                          style={{
                            ...styles.actionCard,
                            opacity: a.done ? 0.5 : 1,
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                            <input
                              type="checkbox"
                              checked={a.done}
                              onChange={() => toggleDone(a.id)}
                              style={{ marginTop: 2, accentColor: "#7B4F2E", cursor: "pointer" }}
                            />
                            <div style={{ flex: 1 }}>
                              <div style={styles.actionTitle}>{a.title}</div>
                              <div style={styles.actionDesc}>{a.description}</div>
                              <div style={styles.actionMeta}>
                                <span style={styles.categoryPill}>{a.category}</span>
                <span style={{ color: "#685039" }}>Due {a.dueDate}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </div>
            </div>
          </div>
        </div>

        {/* Monitor stand */}
        <div style={styles.standNeck} />
        <div style={styles.standBase} />

      </div>
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: "absolute" as const,
    inset: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 100,
    background: "rgba(255, 255, 255, 0.55)",
    backdropFilter: "blur(2px)",
  },
  monitorWrapper: {
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    position: "relative" as const,
  },
  bezel: {
    width: "min(960px, 78vw)",
    height: "min(600px, 70vh)",
    background: "#323232",
    borderRadius: 18,
    padding: 14,
    display: "flex",
    flexDirection: "column" as const,
    boxShadow: "0 24px 60px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.08), 0 0 0 1px #111",
  },
  screen: {
    flex: 1,
    background: "#f4f3ec",
    borderRadius: 7,
    display: "flex",
    flexDirection: "column" as const,
    overflow: "hidden",
    fontFamily: "'Inter', system-ui, sans-serif",
  },
  standNeck: {
    width: 54,
    height: 44,
    background: "#0B0B0B",
  },
  standBase: {
    width: 210,
    height: 20,
    background: "#323232",
    borderRadius: "0 0 10px 10px",
    boxShadow: "0 2px 6px rgba(0,0,0,0.4)",
    border: "1px solid #111",
  },
  body: {
    display: "flex",
    flex: 1,
    overflow: "hidden",
  },
  sidebar: {
    width: 148,
    flexShrink: 0,
    background: "rgba(244, 243, 236, 0.7)",
    borderRight: "1px solid #e5e4e7",
    display: "flex",
    flexDirection: "column" as const,
    padding: "10px 8px",
    gap: 2,
  },
  header: {
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    padding: "14px 20px 12px",
    boxSizing: "border-box" as const,
  },
  title: {
    margin: 0,
    fontSize: 15,
    fontWeight: 700,
    color: "#08060d",
    letterSpacing: "-0.3px",
  },
  subtitle: {
    margin: "3px 0 0",
    fontSize: 11,
    color: "#6b6375",
  },
  closeBtn: {
    position: "absolute" as const,
    top: 8,
    right: 8,
    zIndex: 10,
    background: "rgba(80,80,80,0.9)",
    border: "1px solid rgba(255,255,255,0.15)",
    borderRadius: "50%",
    cursor: "pointer",
    width: 28,
    height: 28,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 13,
    color: "#e0e0e0",
    padding: 0,
  },
  tabBar: {
    display: "flex",
    gap: 0,
    padding: "0 40px",
    maxWidth: 1100,
    width: "100%",
    margin: "0 auto",
    boxSizing: "border-box" as const,
  },
  tab: {
    background: "none",
    border: "none",
    borderLeft: "3px solid transparent",
    borderRadius: "0 8px 8px 0",
    cursor: "pointer",
    padding: "8px 10px",
    fontSize: 12,
    fontWeight: 500,
    color: "#685039",
    textAlign: "left" as const,
    width: "100%",
    transition: "color 0.15s, background 0.15s",
  },
  tabActive: {
    color: "#685039",
    borderLeft: "3px solid #685039",
    background: "rgba(123, 79, 46, 0.08)",
    fontWeight: 600,
  },
  content: {
    flex: 1,
    overflowY: "auto",
    padding: "16px 20px 24px",
  },
  grid2: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 14,
  },
  card: {
    background: "#fff",
    borderRadius: 12,
    padding: "16px 18px",
    border: "none",
    boxShadow: "none",
  },
  cardHeader: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  cardIcon: { fontSize: 16 },
  cardTitle: {
    margin: 0,
    fontSize: 14,
    fontWeight: 600,
    color: "#08060d",
    flex: 1,
  },
  badge: {
    fontSize: 10,
    fontWeight: 600,
    color: "#685039",
    background: "rgba(170, 59, 255, 0.1)",
    padding: "2px 7px",
    borderRadius: 20,
    textTransform: "uppercase",
    letterSpacing: "0.4px",
  },
  summaryHeadline: {
    margin: "0 0 12px",
    fontWeight: 600,
    fontSize: 14,
    color: "#08060d",
    lineHeight: 1.5,
  },
  insightList: {
    margin: 0,
    padding: 0,
    listStyle: "none",
    display: "flex",
    flexDirection: "column",
    gap: 6,
  },
  insightItem: {
    display: "flex",
    gap: 8,
    fontSize: 13,
    color: "#6b6375",
    lineHeight: 1.5,
  },
  bullet: { color: "#685039", flexShrink: 0 },
  bigNumber: {
    fontSize: 28,
    fontWeight: 700,
    color: "#f59e0b",
    lineHeight: 1,
  },
  outOf: { fontSize: 14, color: "#9e98a8", fontWeight: 400 },
  statGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: 12,
    marginTop: 8,
  },
  stat: { textAlign: "center" as const },
  statValue: { fontSize: 24, fontWeight: 700, color: "#08060d" },
  statLabel: { fontSize: 11, color: "#9e98a8", marginTop: 2 },
  themeRow: { display: "flex", flexWrap: "wrap" as const, gap: 6, marginTop: 6 },
  themePill: {
    fontSize: 12,
    background: "rgba(123, 79, 46, 0.1)",
    color: "#685039",
    padding: "3px 10px",
    borderRadius: 20,
    fontWeight: 500,
  },
  themePillSmall: {
    fontSize: 11,
    background: "rgba(244, 243, 236, 0.9)",
    color: "#6b6375",
    padding: "2px 8px",
    borderRadius: 20,
  },
  reportToggle: {
    display: "flex",
    width: "100%",
    background: "none",
    border: "none",
    cursor: "pointer",
    alignItems: "center",
    gap: 12,
    padding: 0,
    textAlign: "left" as const,
  },
  flagDot: {
    display: "inline-block",
    width: 8,
    height: 8,
    borderRadius: "50%",
    background: "#ef4444",
    flexShrink: 0,
  },
  reportDetail: {
    marginTop: 14,
    paddingTop: 14,
    borderTop: "1px solid #e5e4e7",
  },
  label: {
    fontSize: 11,
    fontWeight: 600,
    color: "#9e98a8",
    textTransform: "uppercase" as const,
    letterSpacing: "0.5px",
    display: "block",
    marginBottom: 6,
  },
  actionBtn: {
    background: "none",
    border: "none",
    borderRadius: 8,
    cursor: "pointer",
    fontSize: 12,
    color: "#6b6375",
    padding: "6px 12px",
    textDecoration: "underline",
  },
  feedbackCard: {
    background: "#fff",
    borderRadius: 10,
    padding: "14px 16px",
    border: "none",
  },
  feedbackMeta: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  sentimentDot: {
    width: 24,
    height: 24,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 13,
    background: "rgba(244, 243, 236, 0.9)",
  },
  feedbackWeek: { fontSize: 11, color: "#9e98a8", marginLeft: "auto" },
  quote: { margin: 0, fontSize: 13, color: "#6b6375", lineHeight: 1.6, fontStyle: "italic" },
  priorityLabel: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    fontSize: 12,
    fontWeight: 600,
    color: "#6b6375",
    textTransform: "uppercase" as const,
    letterSpacing: "0.5px",
    marginBottom: 8,
    marginTop: 4,
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: "50%",
    display: "inline-block",
  },
  actionCard: {
    background: "#fff",
    borderRadius: 10,
    padding: "14px 16px",
    border: "none",
    transition: "opacity 0.2s",
  },
  actionTitle: { fontWeight: 600, fontSize: 13, color: "#08060d", marginBottom: 4 },
  actionDesc: { fontSize: 12, color: "#6b6375", lineHeight: 1.5, marginBottom: 8 },
  actionMeta: { display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: "#9e98a8" },
  categoryPill: {
    background: "rgba(244, 243, 236, 0.9)",
    color: "#6b6375",
    padding: "2px 8px",
    borderRadius: 20,
    fontSize: 11,
    fontWeight: 500,
  },
};
