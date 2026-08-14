import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { estimateTextTokens, parseConversation, conversationTokens } from '../src/tokens.ts';
import { trimConversation } from '../src/trim.ts';
import { parseArgs, run } from '../src/cli.ts';

const sample = {
  messages: [
    { role: 'system', content: 'You are terse.' },
    { role: 'user', content: 'old question with several words' },
    { role: 'assistant', content: 'old answer with several words' },
    { role: 'user', content: 'new question' },
  ],
};

test('estimates empty text as zero', () => {
  assert.equal(estimateTextTokens('   '), 0);
});

test('parses array conversations', () => {
  const conversation = parseConversation([{ role: 'user', content: 'hi' }]);
  assert.equal(conversation.messages.length, 1);
  assert.equal(conversation.messages[0].content, 'hi');
});

test('parses object conversations', () => {
  const conversation = parseConversation(sample);
  assert.equal(conversation.messages.length, 4);
  assert.ok(conversationTokens(conversation.messages) > 0);
});

test('rejects messages without content', () => {
  assert.throws(() => parseConversation([{ role: 'user' }]), /content/);
});

test('trims oldest non-system turns', () => {
  const conversation = parseConversation(sample);
  const result = trimConversation(conversation, { maxTokens: 40 });
  assert.equal(result.conversation.messages[0].role, 'system');
  assert.ok(result.removed > 0);
  assert.ok(result.tokensAfter <= 40);
});

test('drops system messages when requested', () => {
  const conversation = parseConversation(sample);
  const result = trimConversation(conversation, { maxTokens: 0, preserveSystem: false });
  assert.equal(result.conversation.messages.length, 0);
  assert.equal(result.tokensAfter, 0);
});

test('parses cli flags', () => {
  const options = parseArgs(['chat.json', '--max-tokens', '3000', '--drop-system', '--pretty']);
  assert.equal(options.file, 'chat.json');
  assert.equal(options.maxTokens, 3000);
  assert.equal(options.preserveSystem, false);
  assert.equal(options.pretty, true);
});

test('runs cli against a temp file', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ctrim-'));
  const file = join(dir, 'chat.json');
  await writeFile(file, JSON.stringify(sample), 'utf8');
  let output = '';
  let errors = '';
  try {
    const code = await run([file, '--max-tokens', '40'], {
      stdout: (text) => { output += text; },
      stderr: (text) => { errors += text; },
    });
    assert.equal(code, 0);
    assert.equal(errors, '');
    const parsed = JSON.parse(output);
    assert.ok(Array.isArray(parsed.messages));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
