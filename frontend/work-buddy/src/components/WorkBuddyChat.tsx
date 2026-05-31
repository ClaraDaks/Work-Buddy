import React, { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import type { KeyboardEvent } from 'react';
import styles from './WorkBuddyChat.module.css';
import type { Message, QuickReply, WorkBuddyChatProps, WorkBuddyChatHandle } from './types';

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

const BUDDY_REPLIES = [
  "Thanks for sharing that. Would you like to turn this into constructive feedback your manager can actually act on?",
  "That sounds really draining. How long has this been going on?",
  "I hear you. It takes courage to put that into words. Want to explore what's driving this?",
  "Got it. Your feelings are valid — let's think about what a good next step might look like.",
];

const WorkBuddyChat = forwardRef<WorkBuddyChatHandle, WorkBuddyChatProps>(function WorkBuddyChat({
  initialMessages = DEFAULT_MESSAGES,
  quickReplies = DEFAULT_QUICK_REPLIES,
  onSendMessage,
  isTyping = false,
  className,
  hideInput = false,
}, ref) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [inputValue, setInputValue] = useState('');
  const [typing, setTyping] = useState(isTyping);
  const [usedQuickReplies, setUsedQuickReplies] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const replyIndex = useRef(0);

  useImperativeHandle(ref, () => ({ send: handleSend }));

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const handleSend = (text: string) => {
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

    setTimeout(() => {
      setTyping(false);
      const buddyMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'buddy',
        text: BUDDY_REPLIES[replyIndex.current % BUDDY_REPLIES.length],
        timestamp: new Date(),
      };
      replyIndex.current += 1;
      setMessages((prev) => [...prev, buddyMsg]);
    }, 2000);
  };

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
                {msg.text}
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
