import test from 'node:test';
import assert from 'node:assert/strict';
import { parseConversation } from '../src/tokens.ts';
import { trimConversation } from '../src/trim.ts';

test('keeps system messages while trimming oldest user turns', () => {
  const conversation = parseConversation({
    messages: [
      { role: 'system', content: 'stay' },
      { role: 'user', content: 'one two three four' },
      { role: 'assistant', content: 'five six seven eight' },
      { role: 'user', content: 'nine ten' },
    ],
  });
  const result = trimConversation(conversation, { maxTokens: 24, preserveSystem: true });
  assert.equal(result.conversation.messages[0].role, 'system');
  assert.ok(result.removed > 0);
  assert.ok(result.tokensAfter <= 24);
});
