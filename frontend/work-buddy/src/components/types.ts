export type MessageSender = 'buddy' | 'user';

export interface Message {
  id: string;
  sender: MessageSender;
  text: string;
  timestamp: Date;
}

export interface QuickReply {
  id: string;
  text: string;
}

export interface SessionInfo {
  employeeId: string;
  bossId: string;
  teamId?: string;
  conversationId: string;
}

export interface WorkBuddyChatProps {
  initialMessages?: Message[];
  quickReplies?: QuickReply[];
  onSendMessage?: (text: string) => void;
  isTyping?: boolean;
  className?: string;
  hideInput?: boolean;
  sessionInfo?: SessionInfo;
}

export interface WorkBuddyChatHandle {
  send: (text: string) => void;
}
