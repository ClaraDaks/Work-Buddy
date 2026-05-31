import { useState, useRef, useEffect } from "react";
import { transcribeAudio } from "./elevenlabs.tsx";

export default function ChatInput({
  onSend,
}: {
  onSend?: (message: string) => void;
}) {
  const [message, setMessage] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "24px";
      textarea.style.height = Math.min(textarea.scrollHeight, 150) + "px";
    }
  }, [message]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const audioBlob = new Blob(chunksRef.current, { type: "audio/webm" });

        setIsTranscribing(true);
        try {
          const text = await transcribeAudio(audioBlob);
          if (text) setMessage((prev) => (prev ? prev + " " + text : text));
        } catch (err) {
          console.error("Transcription error:", err);
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorder.start();
      setIsListening(true);
    } catch (err) {
      console.error("Mic access denied:", err);
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsListening(false);
  };

  const handleMicClick = () => {
    if (isListening) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const handleSend = () => {
    if (message.trim()) {
      onSend?.(message.trim());
      setMessage("");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const hasText = message.trim().length > 0;

  return (
    <div style={styles.wrapper}>
      <div style={styles.container}>
        <div
          style={{
            ...styles.inputRow,
            borderColor: isFocused ? "rgba(75, 114, 65, 0.6)" : "rgba(0,0,0,0.12)",
            boxShadow: isFocused
              ? "0 0 0 1px rgba(75, 114, 65, 0.3), 0 2px 12px rgba(0,0,0,0.08)"
              : "0 2px 12px rgba(0,0,0,0.06)",
          }}
        >
          {/* Mic button */}
          <button
            onClick={handleMicClick}
            disabled={isTranscribing}
            style={{
              ...styles.iconButton,
              color: isListening ? "#A60606" : isTranscribing ? "#BA7517" : "#8C8C8C",
              background: isListening
                ? "rgba(166, 6, 6, 0.08)"
                : isTranscribing
                ? "rgba(186, 117, 23, 0.08)"
                : "transparent",
            }}
            title={isListening ? "Stop recording" : isTranscribing ? "Transcribing..." : "Voice input"}
            aria-label={isListening ? "Stop recording" : "Voice input"}
          >
            {isTranscribing ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <style>{`@keyframes spin-loader { to { transform: rotate(360deg); } }`}</style>
                <g style={{ animation: "spin-loader 1s linear infinite", transformOrigin: "center" }}>
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </g>
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
                {isListening && (
                  <>
                    <style>{`@keyframes pulse-mic { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }`}</style>
                    <circle cx="12" cy="8" r="1.5" fill="#A60606" stroke="none" style={{ animation: "pulse-mic 1s ease-in-out infinite" }} />
                  </>
                )}
              </svg>
            )}
          </button>

          {/* Text input */}
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={isListening ? "Listening..." : isTranscribing ? "Transcribing..." : "Rant about your day..."}
            rows={1}
            style={styles.textarea}
          />

          {/* Send button */}
          <button
            onClick={handleSend}
            disabled={!hasText}
            style={{
              ...styles.sendButton,
              background: hasText ? "#4B7241" : "transparent",
              color: hasText ? "#fff" : "#BCBCBC",
              cursor: hasText ? "pointer" : "default",
              transform: hasText ? "scale(1)" : "scale(0.95)",
            }}
            title="Send message"
            aria-label="Send message"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </button>
        </div>

        <p style={styles.hint}>
          Press <kbd style={styles.kbd}>Enter</kbd> to send, <kbd style={styles.kbd}>Shift+Enter</kbd> for new line
        </p>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    display: "flex",
    justifyContent: "center",
    padding: "16px 20px 20px",
    background: "linear-gradient(to top, rgba(184, 176, 150, 0.95) 60%, rgba(184, 176, 150, 0) 100%)",
    pointerEvents: "auto",
  },
  container: {
    width: "100%",
    maxWidth: 680,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 6,
  },
  inputRow: {
    width: "100%",
    display: "flex",
    alignItems: "flex-end",
    gap: 4,
    padding: "6px 6px 6px 4px",
    borderRadius: 22,
    border: "1.5px solid rgba(0,0,0,0.12)",
    background: "rgba(255, 255, 255, 0.92)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    transition: "border-color 0.2s, box-shadow 0.2s",
  },
  iconButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 36,
    height: 36,
    borderRadius: "50%",
    border: "none",
    cursor: "pointer",
    flexShrink: 0,
    transition: "background 0.15s, color 0.15s",
  },
  textarea: {
    flex: 1,
    border: "none",
    outline: "none",
    resize: "none",
    background: "transparent",
    fontSize: 15,
    lineHeight: "24px",
    fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    color: "#1a1a1a",
    padding: "6px 4px",
    minHeight: 24,
    maxHeight: 150,
    overflowY: "auto",
  },
  sendButton: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 36,
    height: 36,
    borderRadius: "50%",
    border: "none",
    flexShrink: 0,
    transition: "background 0.2s, color 0.2s, transform 0.15s",
  },
  hint: {
    fontSize: 11,
    color: "rgba(60, 55, 45, 0.5)",
    margin: 0,
    fontFamily: "'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    letterSpacing: 0.2,
  },
  kbd: {
    display: "inline-block",
    padding: "1px 5px",
    fontSize: 10,
    fontFamily: "'DM Mono', monospace",
    background: "rgba(255,255,255,0.5)",
    borderRadius: 4,
    border: "1px solid rgba(0,0,0,0.1)",
  },
};