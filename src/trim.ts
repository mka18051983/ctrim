import { conversationTokens } from './tokens.ts';
import type { Conversation, Message } from './tokens.ts';

export interface TrimOptions {
  maxTokens: number;
  preserveSystem?: boolean;
}

export interface TrimResult {
  conversation: Conversation;
  removed: number;
  tokensBefore: number;
  tokensAfter: number;
}

function isSystem(message: Message): boolean {
  return message.role === 'system' || message.role === 'developer';
}

export function trimConversation(conversation: Conversation, options: TrimOptions): TrimResult {
  const maxTokens = options.maxTokens;
  if (!Number.isInteger(maxTokens) || maxTokens < 0) {
    throw new Error('maxTokens must be a non-negative integer');
  }
  const preserveSystem = options.preserveSystem ?? true;
  const original = conversation.messages;
  const tokensBefore = conversationTokens(original);
  if (tokensBefore <= maxTokens) {
    return { conversation, removed: 0, tokensBefore, tokensAfter: tokensBefore };
  }
  const kept = original.slice();
  let removed = 0;
  let index = 0;
  while (conversationTokens(kept) > maxTokens && index < kept.length) {
    if (preserveSystem && isSystem(kept[index])) {
      index += 1;
      continue;
    }
    kept.splice(index, 1);
    removed += 1;
  }
  index = 0;
  while (conversationTokens(kept) > maxTokens && index < kept.length) {
    kept.splice(index, 1);
    removed += 1;
  }
  const tokensAfter = conversationTokens(kept);
  return {
    conversation: { ...conversation, messages: kept },
    removed,
    tokensBefore,
    tokensAfter,
  };
}
