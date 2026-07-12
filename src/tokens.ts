export interface Message {
  role: string;
  content: string;
  [key: string]: unknown;
}

export interface Conversation {
  messages: Message[];
  [key: string]: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseMessage(value: unknown, index: number): Message {
  if (!isRecord(value)) {
    throw new Error(`message ${index} is not an object`);
  }
  if (typeof value.role !== 'string' || value.role.length === 0) {
    throw new Error(`message ${index} has no role`);
  }
  if (typeof value.content !== 'string') {
    throw new Error(`message ${index} has no string content`);
  }
  return { ...value, role: value.role, content: value.content };
}

export function parseConversation(input: unknown): Conversation {
  if (Array.isArray(input)) {
    return { messages: input.map(parseMessage) };
  }
  if (!isRecord(input) || !Array.isArray(input.messages)) {
    throw new Error('conversation must be an array or an object with messages');
  }
  return { ...input, messages: input.messages.map(parseMessage) };
}

export function estimateTextTokens(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  return Math.max(words, Math.ceil(trimmed.length / 4));
}

export function messageTokens(message: Message): number {
  return 4 + estimateTextTokens(message.role) + estimateTextTokens(message.content);
}

export function conversationTokens(messages: Message[]): number {
  let total = 0;
  for (const message of messages) {
    total += messageTokens(message);
  }
  return total;
}
