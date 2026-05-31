import { useState, useCallback, useRef } from "react";
import OfficeBackground from "./components/OfficeBackground";
import ChatInput from "./components/ChatInput";
import ManagerDashboard from "./components/ManagerDashboard";

interface PaperBall {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
}

const PUPPET_CENTER_X = 0.50;
const PUPPET_CENTER_Y = 0.58;

export default function App() {
  const [isJumping, setIsJumping] = useState(false);
  const [paperBalls, setPaperBalls] = useState<PaperBall[]>([]);
  const [showManager, setShowManager] = useState(false);
  const nextId = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleSend = (message: string) => {
    console.log("Sent:", message);
    // TODO: Send to Gemini API
  };

  const throwPaperBall = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("[data-chat-input]")) return;

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    const targetX = rect.width * PUPPET_CENTER_X;
    const targetY = rect.height * PUPPET_CENTER_Y;
    const id = nextId.current++;

    setPaperBalls((prev) => [...prev, { id, startX: clickX, startY: clickY, targetX, targetY }]);

    setTimeout(() => {
      setIsJumping(true);
      setTimeout(() => setIsJumping(false), 500);
    }, 500);

    setTimeout(() => {
      setPaperBalls((prev) => prev.filter((b) => b.id !== id));
    }, 800);
  }, []);

  if (showManager) {
    return (
      <div style={{ width: "100vw", height: "100vh" }}>
        <OfficeBackground isJumping={false}>
          <ManagerDashboard onClose={() => setShowManager(false)} />
        </OfficeBackground>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onClick={throwPaperBall}
      className="page-enter"
      style={{ cursor: "crosshair", width: "100vw", height: "100vh" }}
    >
      <OfficeBackground isJumping={isJumping}>
        {paperBalls.map((ball) => (
          <div
            key={ball.id}
            style={{
              position: "absolute",
              left: ball.startX,
              top: ball.startY,
              width: 50,
              height: 50,
              pointerEvents: "none",
              zIndex: 50,
              animation: `throwBall-${ball.id} 0.6s cubic-bezier(0.2, 0, 0.3, 1) forwards`,
            }}
          >
            <img
              src="/paperball.png"
              alt="paper ball"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                animation: "spinBall 0.6s linear",
              }}
            />
            <style>{`
              @keyframes throwBall-${ball.id} {
                0% { transform: translate(0, 0) scale(1); opacity: 1; }
                60% { transform: translate(${ball.targetX - ball.startX}px, ${ball.targetY - ball.startY - 120}px) scale(0.8); opacity: 1; }
                85% { transform: translate(${ball.targetX - ball.startX}px, ${ball.targetY - ball.startY}px) scale(0.6); opacity: 1; }
                100% { transform: translate(${ball.targetX - ball.startX}px, ${ball.targetY - ball.startY + 20}px) scale(0.4); opacity: 0; }
              }
            `}</style>
          </div>
        ))}

        <style>{`@keyframes spinBall { 0% { transform: rotate(0deg); } 100% { transform: rotate(720deg); } }`}</style>

        <div data-chat-input style={{ cursor: "default" }}>
          <ChatInput onSend={handleSend} />
        </div>

        {/* Manager Dashboard button */}
        <button
          data-chat-input
          onClick={() => setShowManager(true)}
          title="Manager View"
          style={{
            position: "fixed",
            top: 16,
            right: 20,
            zIndex: 100,
            background: "rgba(255,255,255,0.88)",
            border: "1px solid rgba(0,0,0,0.12)",
            borderRadius: "50%",
            cursor: "pointer",
            width: 38,
            height: 38,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 18,
            boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
            backdropFilter: "blur(6px)",
            padding: 0,
          }}
        >
          📊
        </button>
      </OfficeBackground>
    </div>
  );
}
