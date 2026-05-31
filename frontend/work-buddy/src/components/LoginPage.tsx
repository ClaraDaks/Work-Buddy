import { useState } from "react";

const DIVISIONS = [
  "Engineering - 012",
  "Finance - 651",
  "HR - 376",
  "Operations - 928",
];

const MANAGER_CODE = "MANAGER2026";

type Role = "employee" | "manager";

interface LoginPageProps {
  onLogin: (role: Role, division?: string, id?: string) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [role, setRole] = useState<Role>("employee");
  const [managerId, setManagerId] = useState("");
  const [division, setDivision] = useState(DIVISIONS[0]);
  const [managerCode, setManagerCode] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (role === "manager") {
      if (!managerId.trim()) {
        setError("Please enter your Manager ID.");
        return;
      }
      if (managerCode !== MANAGER_CODE) {
        setError("Invalid manager code.");
        return;
      }
      onLogin("manager", undefined, managerId.trim());
    } else {
      onLogin("employee", division);
    }
  };

  return (
    <div style={styles.bg} className="page-enter">
      <div style={styles.card}>
        {/* Logo / title */}
        <div style={styles.logoRow}>
          <span style={styles.logoIcon}>💼</span>
          <span style={styles.logoText}>Work Buddy</span>
        </div>
        <p style={styles.tagline}>Your weekly pulse, at a glance.</p>

        {/* Role toggle */}
        <div style={styles.roleToggle}>
          <button
            type="button"
            onClick={() => { setRole("employee"); setError(""); }}
            style={{ ...styles.roleBtn, ...(role === "employee" ? styles.roleBtnActive : {}) }}
          >
            Employee
          </button>
          <button
            type="button"
            onClick={() => { setRole("manager"); setError(""); }}
            style={{ ...styles.roleBtn, ...(role === "manager" ? styles.roleBtnActive : {}) }}
          >
            Manager
          </button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          {/* ID field — manager only */}
          {role === "manager" && (
            <>
              <label style={styles.label}>Manager ID</label>
              <input
                style={styles.input}
                type="text"
                placeholder="e.g. MGR-007"
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
                autoFocus
              />
            </>
          )}

          {/* Division — employee only */}
          {role === "employee" && (
            <>
              <label style={styles.label}>Division</label>
              <select
                style={styles.select}
                value={division}
                onChange={(e) => setDivision(e.target.value)}
              >
                {DIVISIONS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </>
          )}

          {/* Manager code — manager only */}
          {role === "manager" && (
            <>
              <label style={styles.label}>Manager Code</label>
              <input
                style={styles.input}
                type="password"
                placeholder="Enter your access code"
                value={managerCode}
                onChange={(e) => setManagerCode(e.target.value)}
              />
            </>
          )}

          {error && <p style={styles.error}>{error}</p>}

          <button type="submit" style={styles.submitBtn}>
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  bg: {
    width: "100vw",
    height: "100vh",
    background: "linear-gradient(135deg, #f4f3ec 0%, #ece8e0 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    background: "#fff",
    borderRadius: 20,
    padding: "40px 44px 36px",
    width: 380,
    boxShadow: "0 8px 40px rgba(0,0,0,0.10)",
  },
  logoRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 4,
  },
  logoIcon: {
    fontSize: 28,
  },
  logoText: {
    fontSize: 22,
    fontWeight: 700,
    color: "#08060d",
    letterSpacing: "-0.5px",
  },
  tagline: {
    margin: "0 0 28px",
    fontSize: 13,
    color: "#9e98a8",
    textAlign: "center",
  },
  roleToggle: {
    display: "flex",
    background: "#f4f3ec",
    borderRadius: 10,
    padding: 3,
    marginBottom: 24,
    gap: 3,
  },
  roleBtn: {
    flex: 1,
    padding: "8px 0",
    border: "none",
    borderRadius: 8,
    background: "transparent",
    cursor: "pointer",
    fontSize: 13,
    fontWeight: 500,
    color: "#9e98a8",
    transition: "all 0.15s",
  },
  roleBtnActive: {
    background: "#fff",
    color: "#08060d",
    fontWeight: 600,
    boxShadow: "0 1px 4px rgba(0,0,0,0.10)",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: 0,
  },
  label: {
    fontSize: 12,
    fontWeight: 600,
    color: "#6b6375",
    textTransform: "uppercase" as const,
    letterSpacing: "0.5px",
    marginBottom: 6,
    marginTop: 14,
  },
  input: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1.5px solid #e5e4e7",
    fontSize: 14,
    color: "#08060d",
    background: "#fafafa",
    outline: "none",
    width: "100%",
    boxSizing: "border-box" as const,
  },
  select: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1.5px solid #e5e4e7",
    fontSize: 14,
    color: "#08060d",
    background: "#fafafa",
    outline: "none",
    width: "100%",
    boxSizing: "border-box" as const,
    cursor: "pointer",
  },
  error: {
    margin: "10px 0 0",
    fontSize: 12,
    color: "#ef4444",
  },
  submitBtn: {
    marginTop: 24,
    padding: "12px 0",
    borderRadius: 12,
    border: "none",
    background: "#7B4F2E",
    color: "#fff",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
    letterSpacing: "0.2px",
    transition: "opacity 0.15s",
  },
};
