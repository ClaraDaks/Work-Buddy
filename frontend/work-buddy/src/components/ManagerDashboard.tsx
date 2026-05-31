import { useState } from "react";

const API_URL = (import.meta as unknown as { env: Record<string, string> }).env.VITE_API_URL || 'http://localhost:8000';

// ── Types ─────────────────────────────────────────────────────────────────────

interface AIAction {
  id: number;
  priority: 'high' | 'medium' | 'low';
  category: string;
  title: string;
  description: string;
  dueDate: string;
  done: boolean;
}

interface AIDashboardData {
  headline: string;
  insights: string[];
  themes: string[];
  moodScore?: number;
  actions: AIAction[];
  throwInsight?: string;
  sourceCount: number;
  employeeCount?: number;
}

interface ThrowHistory {
  total: number;
  today: number;
  byHour: { hour: number; count: number }[];
}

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

// ── Main dashboard ────────────────────────────────────────────────────────────

function ThrowChart({ data }: { data: { hour: number; count: number }[] }) {
  if (!data.length) return <p style={{ margin: 0, fontSize: 12, color: "#9e98a8" }}>No throws recorded today.</p>;
  const W = 260, H = 60, pad = 4;
  const maxCount = Math.max(...data.map(d => d.count), 1);
  const barW = Math.max(8, (W - pad * 2) / data.length - 3);
  return (
    <div style={{ overflowX: "auto" }}>
      <svg width={W} height={H + 18} style={{ display: "block" }}>
        {data.map((d, i) => {
          const barH = Math.max(4, ((d.count / maxCount) * (H - pad * 2)));
          const x = pad + i * ((W - pad * 2) / data.length);
          const y = H - barH;
          return (
            <g key={d.hour}>
              <rect x={x} y={y} width={barW} height={barH} rx={3} fill="#ef4444" opacity={0.75} />
              <text x={x + barW / 2} y={H + 13} textAnchor="middle" fontSize={9} fill="#9e98a8">
                {d.hour}:00
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function ManagerDashboard({ onClose, managerId, throwCount = 0 }: {
  onClose: () => void;
  managerId?: string;
  throwCount?: number;
}) {
  const [activeTab, setActiveTab] = useState<"overview" | "reports" | "actions">("overview");
  const [aiData, setAiData] = useState<AIDashboardData | null>(null);
  const [actions, setActions] = useState<AIAction[]>([]);
  const [throwHistory, setThrowHistory] = useState<ThrowHistory | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);

  const toggleDone = (id: number) =>
    setActions((prev) => prev.map((a) => (a.id === id ? { ...a, done: !a.done } : a)));

  const pendingCount = actions.filter((a) => !a.done).length;

  const regenerate = async () => {
    setRegenerating(true);
    setRegenError(null);
    try {
      // Fetch throw history and summary in parallel
      const [throwRes, summaryRes] = await Promise.all([
        fetch(`${API_URL}/api/throws`),
        fetch(`${API_URL}/api/summary`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bossId: managerId ?? 'unknown', throwCount }),
        }),
      ]);
      const throwData = await throwRes.json() as ThrowHistory & { error?: string };
      if (throwRes.ok) setThrowHistory(throwData);

      const data = await summaryRes.json() as AIDashboardData & { error?: string };
      if (!summaryRes.ok) throw new Error(data.error ?? 'Regeneration failed.');
      const withIds: AIAction[] = Array.isArray(data.actions)
        ? data.actions.map((a, i) => ({ ...a, id: i + 1, done: false }))
        : [];
      const safe: AIDashboardData = {
        headline: data.headline ?? 'Summary generated.',
        insights: Array.isArray(data.insights) ? data.insights : [],
        themes: Array.isArray(data.themes) ? data.themes : [],
        moodScore: typeof data.moodScore === 'number' ? data.moodScore : undefined,
        actions: withIds,
        throwInsight: data.throwInsight,
        sourceCount: data.sourceCount ?? 0,
        employeeCount: data.employeeCount,
      };
      setAiData(safe);
      setActions(withIds);
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setRegenerating(false);
    }
  };

  const tabs: { key: typeof activeTab; label: string }[] = [
    { key: "overview", label: "Overview" },
    { key: "reports", label: "Weekly Report" },
    { key: "actions", label: actions.length ? `Actions (${pendingCount})` : "Actions" },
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
              <div style={{ ...styles.header, justifyContent: "space-between" }}>
                <div>
                  <h1 style={styles.title}>Manager Dashboard</h1>
                  <p style={styles.subtitle}>
                    Team pulse · {managerId ? `Team: ${managerId}` : "Week of May 26, 2026"}
                    {aiData ? ` · ${aiData.sourceCount} messages · ${aiData.employeeCount ?? "?"} employees` : ""}
                  </p>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                  <button
                    onClick={regenerate}
                    disabled={regenerating}
                    title="Regenerate all dashboard content from MongoDB"
                    style={{
                      background: regenerating ? "#d4b8a6" : "#7B4F2E",
                      color: "#fff",
                      border: "none",
                      borderRadius: 8,
                      padding: "6px 14px",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: regenerating ? "not-allowed" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      whiteSpace: "nowrap" as const,
                    }}
                  >
                    <span style={regenerating ? { display: "inline-block", animation: "spin 1s linear infinite" } : {}}>
                      {regenerating ? "⏳" : "↻"}
                    </span>
                    {regenerating ? "Regenerating…" : "Regenerate"}
                  </button>
                  {regenError && (
                    <span style={{ fontSize: 10, color: "#ef4444", maxWidth: 180, textAlign: "right" as const }}>{regenError}</span>
                  )}
                </div>
              </div>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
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
              {!aiData ? (
                <div style={{ ...styles.card, gridColumn: "1 / -1", textAlign: "center" as const, padding: "36px 20px", color: "#9e98a8" }}>
                  <div style={{ fontSize: 32, marginBottom: 12 }}>📊</div>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>
                    No data loaded yet.<br />
                    Click <strong style={{ color: "#7B4F2E" }}>↻ Regenerate</strong> to pull live insights from MongoDB.
                  </p>
                </div>
              ) : (
                <>
                  {/* Summary card */}
                  <div style={{ ...styles.card, gridColumn: "1 / -1" }}>
                    <div style={styles.cardHeader}>
                      <h2 style={styles.cardTitle}>This Week's Summary</h2>
                    </div>
                    <p style={styles.summaryHeadline}>{aiData.headline}</p>
                    <ul style={styles.insightList}>
                      {(aiData.insights ?? []).map((ins, i) => (
                        <li key={i} style={styles.insightItem}>
                          <span style={styles.bullet}>•</span> {ins}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Mood score */}
                  {aiData.moodScore != null && (
                    <div style={styles.card}>
                      <div style={styles.cardHeader}>
                        <h2 style={styles.cardTitle}>Mood Score</h2>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 8 }}>
                        <div>
                          <div style={styles.bigNumber}>
                            {aiData.moodScore.toFixed(1)}
                            <span style={styles.outOf}>/5</span>
                          </div>
                          <div style={{ fontSize: 11, marginTop: 4, color: aiData.moodScore >= 4 ? "#22c55e" : aiData.moodScore >= 3 ? "#f59e0b" : "#ef4444" }}>
                            {aiData.moodScore >= 4 ? "▲ Positive" : aiData.moodScore >= 3 ? "● Neutral" : "▼ Needs attention"}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Team snapshot */}
                  <div style={styles.card}>
                    <div style={styles.cardHeader}>
                      <h2 style={styles.cardTitle}>Team Snapshot</h2>
                    </div>
                    <div style={styles.statGrid}>
                      <div style={styles.stat}>
                        <div style={styles.statValue}>{aiData.employeeCount ?? "—"}</div>
                        <div style={styles.statLabel}>Employees</div>
                      </div>
                      <div style={styles.stat}>
                        <div style={{ ...styles.statValue, color: "#7B4F2E" }}>{aiData.sourceCount}</div>
                        <div style={styles.statLabel}>Messages</div>
                      </div>
                      <div style={styles.stat}>
                        <div style={{ ...styles.statValue, color: "#f59e0b" }}>{pendingCount}</div>
                        <div style={styles.statLabel}>Pending actions</div>
                      </div>
                      <div style={styles.stat}>
                        <div style={{ ...styles.statValue, color: throwCount > 0 ? "#ef4444" : "#22c55e" }}>{throwCount}</div>
                        <div style={styles.statLabel}>Paper balls 🎯</div>
                      </div>
                    </div>
                  </div>

                  {/* Top themes */}
                  <div style={{ ...styles.card, gridColumn: "1 / -1" }}>
                    <div style={styles.cardHeader}>
                      <h2 style={styles.cardTitle}>Top Themes</h2>
                    </div>
                    <div style={styles.themeRow}>
                      {(aiData.themes ?? []).map((t) => (
                        <span key={t} style={styles.themePill}>{t}</span>
                      ))}
                    </div>
                  </div>

                  {/* Paper ball timeline */}
                  {throwHistory && (
                    <div style={{ ...styles.card, gridColumn: "1 / -1" }}>
                      <div style={styles.cardHeader}>
                        <h2 style={styles.cardTitle}>🎯 Paper Ball Throws — Today</h2>
                        <span style={{ fontSize: 11, color: "#9e98a8", marginLeft: "auto" }}>
                          {throwHistory.today} today · {throwHistory.total} total
                        </span>
                      </div>
                      <ThrowChart data={throwHistory.byHour} />
                    </div>
                  )}

                  {/* Throw insight */}
                  {(throwHistory?.total ?? throwCount) > 0 && (
                    <div style={{ ...styles.card, gridColumn: "1 / -1", background: "rgba(239,68,68,0.04)", border: "1px solid rgba(239,68,68,0.12)" }}>
                      <div style={styles.cardHeader}>
                        <h2 style={{ ...styles.cardTitle, color: "#ef4444" }}>🎯 Frustration Signal</h2>
                      </div>
                      <p style={{ margin: 0, fontSize: 13, color: "#374151", lineHeight: 1.6 }}>
                        {(() => {
                          const total = throwHistory?.total ?? throwCount;
                          return aiData?.throwInsight ||
                            `Employees threw ${total} paper ball${total !== 1 ? 's' : ''} this session — a potential indicator of engagement level or stress.${total >= 10 ? ' High throw count may indicate significant frustration.' : total >= 5 ? ' Moderate throw activity noted.' : ' Generally calm session.'}`;
                        })()}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ── Weekly Report ────────────────────────────────────── */}
          {activeTab === "reports" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {!aiData ? (
                <div style={{ ...styles.card, textAlign: "center" as const, padding: "36px 20px", color: "#9e98a8" }}>
                  <div style={{ fontSize: 32, marginBottom: 12 }}>📋</div>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>
                    No report generated yet.<br />
                    Click <strong style={{ color: "#7B4F2E" }}>↻ Regenerate</strong> to analyse employee chats.
                  </p>
                </div>
              ) : (
                <>
                  <div style={styles.card}>
                    <div style={styles.cardHeader}>
                      <h2 style={styles.cardTitle}>Latest AI Report</h2>
                      <span style={{ fontSize: 11, color: "#9e98a8" }}>
                        {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                    </div>
                    <div style={{ marginBottom: 14 }}>
                      <span style={styles.label}>Headline</span>
                      <p style={{ ...styles.summaryHeadline, margin: 0 }}>{aiData.headline}</p>
                    </div>
                    {aiData.moodScore != null && (
                      <div style={{ marginBottom: 14 }}>
                        <span style={styles.label}>Team Mood Score</span>
                        <div style={{ width: 180, marginTop: 4 }}>
                          <MoodBar score={aiData.moodScore} />
                        </div>
                      </div>
                    )}
                    <div style={{ marginBottom: 14 }}>
                      <span style={styles.label}>Top Themes</span>
                      <div style={styles.themeRow}>
                        {(aiData.themes ?? []).map((t) => (
                          <span key={t} style={styles.themePill}>{t}</span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span style={styles.label}>Key Insights</span>
                      <ul style={{ ...styles.insightList, marginTop: 6 }}>
                        {(aiData.insights ?? []).map((ins, i) => (
                          <li key={i} style={styles.insightItem}>
                            <span style={styles.bullet}>•</span> {ins}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid #e5e4e7", display: "flex", gap: 16, fontSize: 12, color: "#9e98a8" }}>
                      <span>{aiData.sourceCount} messages analysed</span>
                      {aiData.employeeCount != null && <span>{aiData.employeeCount} employees</span>}
                      {throwCount > 0 && <span style={{ color: "#ef4444" }}>🎯 {throwCount} paper balls</span>}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── Feedback ─────────────────────────────────────────── */}
          {/* ── Actions ──────────────────────────────────────────── */}
          {activeTab === "actions" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {!aiData || actions.length === 0 ? (
                <div style={{ ...styles.card, textAlign: "center" as const, padding: "36px 20px", color: "#9e98a8" }}>
                  <div style={{ fontSize: 32, marginBottom: 12 }}>✅</div>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6 }}>
                    No action items yet.<br />
                    Click <strong style={{ color: "#7B4F2E" }}>↻ Regenerate</strong> to generate AI-recommended actions.
                  </p>
                </div>
              ) : (
                (["high", "medium", "low"] as const).map((priority) => {
                  const group = actions.filter((a) => a.priority === priority);
                  if (!group.length) return null;
                  return (
                    <div key={priority}>
                      <div style={styles.priorityLabel}>
                        <span style={{ ...styles.priorityDot, background: PRIORITY_COLOR[priority] }} />
                        {priority.charAt(0).toUpperCase() + priority.slice(1)} priority
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {group.map((a) => (
                          <div key={a.id} style={{ ...styles.actionCard, opacity: a.done ? 0.5 : 1 }}>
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
                })
              )}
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
