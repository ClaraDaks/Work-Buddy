import React, { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import type { KeyboardEvent } from 'react';
import styles from './WorkBuddyChat.module.css';
import type { Message, QuickReply, WorkBuddyChatProps, WorkBuddyChatHandle } from './types';

const API_URL = (import.meta as unknown as { env: Record<string, string> }).env.VITE_API_URL || 'http://localhost:8000';

const DEFAULT_MESSAGES: Message[] = [
  {
    id: '1',
    sender: 'buddy',
    text: "Hey, how's work been feeling lately? No pressure — this is just for you.",
    timestamp: new Date(),
  },
];

const DEFAULT_QUICK_REPLIES: QuickReply[] = [
  { id: 'q1', text: "Honestly pretty good 😊" },
  { id: 'q2', text: "A bit stressed lately" },
  { id: 'q3', text: "Struggling with my workload" },
];

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).toLowerCase();
}

function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const parts: React.ReactNode[] = [];
    const regex = /\*\*(.+?)\*\*|\*(.+?)\*/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIndex) parts.push(line.slice(lastIndex, match.index));
      if (match[1] !== undefined) parts.push(<strong key={match.index}>{match[1]}</strong>);
      else if (match[2] !== undefined) parts.push(<em key={match.index}>{match[2]}</em>);
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < line.length) parts.push(line.slice(lastIndex));
    return (
      <span key={lineIdx}>
        {parts}
        {lineIdx < lines.length - 1 && <br />}
      </span>
    );
  });
}

const TypingIndicator: React.FC = () => (
  <div className={styles.typingRow}>
    <div className={styles.miniAvatar} aria-hidden="true">WB</div>
    <div className={styles.typingBubble} aria-label="Work Buddy is typing">
      <span className={styles.typingDot} />
      <span className={styles.typingDot} />
      <span className={styles.typingDot} />
    </div>
  </div>
);

const WorkBuddyChat = forwardRef<WorkBuddyChatHandle, WorkBuddyChatProps>(function WorkBuddyChat({
  initialMessages = DEFAULT_MESSAGES,
  quickReplies = DEFAULT_QUICK_REPLIES,
  onSendMessage,
  isTyping = false,
  className,
  hideInput = false,
  sessionInfo,
}, ref) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [inputValue, setInputValue] = useState('');
  const [typing, setTyping] = useState(isTyping);
  const [usedQuickReplies, setUsedQuickReplies] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<Message[]>(initialMessages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const handleSend = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: trimmed,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setTyping(true);
    setUsedQuickReplies(true);
    onSendMessage?.(trimmed);

    try {
      const history = [...messagesRef.current, userMsg].map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.text,
      }));

      const payload = {
        messages: history,
        employeeId: sessionInfo?.employeeId ?? 'anonymous',
        bossId: sessionInfo?.bossId ?? 'unknown',
        teamId: sessionInfo?.teamId,
        conversationId: sessionInfo?.conversationId,
      };
      console.log('[WorkBuddy] POST /api/chat →', payload);

      const res = await fetch(`${API_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json() as { reply?: string; error?: string };
      console.log(`[WorkBuddy] POST /api/chat ← ${res.status}`, data);

      const replyText = res.ok
        ? (data.reply || 'No response.')
        : (data.error || 'Something went wrong.');

      setTyping(false);
      setMessages((prev) => [
        ...prev,
        { id: (Date.now() + 1).toString(), sender: 'buddy', text: replyText, timestamp: new Date() },
      ]);
    } catch (err) {
      console.error('[WorkBuddy] POST /api/chat failed:', err);
      setTyping(false);
      setMessages((prev) => [
        ...prev,
        { id: (Date.now() + 1).toString(), sender: 'buddy', text: "I had trouble connecting. Please check the backend and try again.", timestamp: new Date() },
      ]);
    }
  };

  useImperativeHandle(ref, () => ({ send: handleSend }));

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(inputValue);
    }
  };

  return (
    <div className={`${styles.phone} ${className ?? ''}`} role="main" aria-label="Work Buddy chat">
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.avatar} aria-hidden="true">💬</div>
        <div>
          <p className={styles.headerTitle}>Work Buddy</p>
          <p className={styles.headerSubtitle}>
            <span className={styles.statusDot} aria-hidden="true" />
            Here to listen
          </p>
        </div>
        <div className={styles.headerActions} aria-label="More options">···</div>
      </header>

      {/* Messages */}
      <section className={styles.messages} aria-live="polite" aria-label="Messages">
        <p className={styles.dateLabel}>Today · confidential</p>

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`${styles.messageRow} ${msg.sender === 'user' ? styles.user : ''}`}
          >
            {msg.sender === 'buddy' && (
              <div className={styles.miniAvatar} aria-hidden="true">WB</div>
            )}
            <div>
              <div className={`${styles.bubble} ${styles[msg.sender]}`}>
                {msg.sender === 'buddy' ? renderMarkdown(msg.text) : msg.text}
              </div>
              {msg.sender === 'user' && (
                <p className={styles.bubbleTime}>{formatTime(msg.timestamp)}</p>
              )}
            </div>
          </div>
        ))}

        {typing && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </section>

      {/* Quick replies — show until user sends their first message */}
      {!typing && !usedQuickReplies && quickReplies.length > 0 && (
        <div className={styles.quickReplies} aria-label="Quick reply options">
          <p className={styles.quickRepliesLabel}>Quick replies</p>
          {quickReplies.map((qr) => (
            <button
              key={qr.id}
              className={styles.quickReplyChip}
              onClick={() => handleSend(qr.text)}
            >
              {qr.text}
            </button>
          ))}
        </div>
      )}

      {/* Input — hidden when parent controls sending */}
      {!hideInput && (
        <div className={styles.inputArea}>
          <input
            className={styles.input}
            type="text"
            placeholder="Share what's on your mind…"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Type a message"
            data-chat-input
          />
          <button
            className={styles.sendButton}
            onClick={() => handleSend(inputValue)}
            disabled={!inputValue.trim()}
            aria-label="Send message"
            data-chat-input
          >
            ↑
          </button>
        </div>
      )}
    </div>
  );
});

export default WorkBuddyChat;
