import { useState, useCallback, useRef } from "react";
import OfficeBackground from "./components/OfficeBackground";
import ChatInput from "./components/ChatInput";
import ManagerDashboard from "./components/ManagerDashboard";
import LoginPage from "./components/LoginPage";
import WorkBuddyChat from "./components/WorkBuddyChat";
import type { WorkBuddyChatHandle, SessionInfo } from "./components/types";

const API_URL = (import.meta as unknown as { env: Record<string, string> }).env.VITE_API_URL || 'http://localhost:8000';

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
  const [page, setPage] = useState<"login" | "employee" | "manager">("login");
  const [userRole, setUserRole] = useState<"employee" | "manager">("employee");
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | undefined>(undefined);
  const [isJumping, setIsJumping] = useState(false);
  const [paperBalls, setPaperBalls] = useState<PaperBall[]>([]);
  const [throwCount, setThrowCount] = useState(0);
  const [chatPos, setChatPos] = useState(() => ({ x: 14, y: window.innerHeight - 490 }));
  const nextId = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<WorkBuddyChatHandle>(null);
  const dragState = useRef<{ startMouseX: number; startMouseY: number; startPosX: number; startPosY: number } | null>(null);

  const handleChatDragStart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragState.current = {
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startPosX: chatPos.x,
      startPosY: chatPos.y,
    };
    const CHAT_W = 300;
    const CHAT_H = 360;
    const onMouseMove = (ev: MouseEvent) => {
      if (!dragState.current) return;
      const rawX = dragState.current.startPosX + (ev.clientX - dragState.current.startMouseX);
      const rawY = dragState.current.startPosY + (ev.clientY - dragState.current.startMouseY);
      setChatPos({
        x: Math.max(0, Math.min(rawX, window.innerWidth - CHAT_W)),
        y: Math.max(0, Math.min(rawY, window.innerHeight - CHAT_H)),
      });
    };
    const onMouseUp = () => {
      dragState.current = null;
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const handleSend = (message: string) => {
    chatRef.current?.send(message);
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
    setThrowCount((c) => c + 1);

    // Persist throw to MongoDB (fire-and-forget)
    fetch(`${API_URL}/api/throw`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employeeId: sessionInfo?.employeeId ?? 'unknown', sessionId: sessionInfo?.conversationId }),
    }).catch(() => {/* ignore */});

    setTimeout(() => {
      setIsJumping(true);
      setTimeout(() => setIsJumping(false), 500);
    }, 500);

    setTimeout(() => {
      setPaperBalls((prev) => prev.filter((b) => b.id !== id));
    }, 800);
  }, [sessionInfo]);

  if (page === "login") {
    return (
      <LoginPage
        onLogin={(role, division, id) => {
          setUserRole(role);
          setSessionInfo({
            employeeId: crypto.randomUUID(),
            bossId: id ?? division ?? "unknown",
            teamId: division,
            conversationId: crypto.randomUUID(),
          });
          setPage("employee");
        }}
      />
    );
  }

  if (page === "manager") {
    return (
      <div style={{ width: "100vw", height: "100vh" }}>
        <OfficeBackground isJumping={false}>
          <ManagerDashboard onClose={() => setPage("employee")} managerId={sessionInfo?.bossId} throwCount={throwCount} />
        </OfficeBackground>
        {/* WorkBuddy chat panel — draggable, same as employee view */}
        <div
          data-chat-input
          style={{
            position: "fixed",
            left: chatPos.x,
            top: chatPos.y,
            width: 300,
            height: 360,
            zIndex: 90,
            cursor: "default",
          }}
        >
          <div
            onMouseDown={handleChatDragStart}
            title="Drag to move"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 58,
              borderRadius: "24px 24px 0 0",
              zIndex: 10,
              cursor: "grab",
            }}
          />
          <WorkBuddyChat ref={chatRef} hideInput sessionInfo={sessionInfo} />
        </div>
        <div data-chat-input style={{ cursor: "default" }}>
          <ChatInput onSend={handleSend} />
        </div>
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

        {/* WorkBuddy chat panel — draggable */}
        <div
          data-chat-input
          style={{
            position: "fixed",
            left: chatPos.x,
            top: chatPos.y,
            width: 300,
            height: 360,
            zIndex: 90,
            cursor: "default",
          }}
        >
          {/* Transparent drag handle over the header area */}
          <div
            onMouseDown={handleChatDragStart}
            title="Drag to move"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 58,
              borderRadius: "24px 24px 0 0",
              zIndex: 10,
              cursor: "grab",
            }}
          />
          <WorkBuddyChat ref={chatRef} hideInput sessionInfo={sessionInfo} />
        </div>

        {/* WorkBuddy chat input bar */}
        <div data-chat-input style={{ cursor: "default" }}>
          <ChatInput onSend={handleSend} />
        </div>

        {/* Manager Dashboard button — managers only */}
        {userRole === "manager" && (
        <button
          data-chat-input
          onClick={() => setPage("manager")}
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
        )}
      </OfficeBackground>
    </div>
  );
}
