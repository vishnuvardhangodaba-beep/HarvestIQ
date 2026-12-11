import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assistantErrorMessage, assistantHistoryForRequest, normalizeAssistantQuestion, shouldSubmitAssistantQuestion } from '../src/utils/assistantInput.js';

test('custom questions are trimmed and whitespace-only input is empty', () => {
  assert.equal(normalizeAssistantQuestion('  How can I reduce losses?  '), 'How can I reduce losses?');
  assert.equal(normalizeAssistantQuestion('   '), '');
});

test('Enter submits, while Shift+Enter and active IME composition keep editing', () => {
  assert.equal(shouldSubmitAssistantQuestion({ key: 'Enter', shiftKey: false, isComposing: false }), true);
  assert.equal(shouldSubmitAssistantQuestion({ key: 'Enter', shiftKey: true, isComposing: false }), false);
  assert.equal(shouldSubmitAssistantQuestion({ key: 'Enter', shiftKey: false, isComposing: true }), false);
  assert.equal(shouldSubmitAssistantQuestion({ key: 'a', shiftKey: false, isComposing: false }), false);
});

test('follow-up history keeps the latest 12 valid turns and fits backend limits', () => {
  const messages = Array.from({ length: 14 }, (_, index) => ({
    role: index % 2 ? 'assistant' : 'user',
    content: `${index}-${'x'.repeat(3200)}`,
  }));
  messages.push({ role: 'system', content: 'must not be forwarded' }, { role: 'user', content: '   ' });
  const history = assistantHistoryForRequest(messages);
  assert.equal(history.length, 12);
  assert.equal(history[0].content.startsWith('2-'), true);
  assert.equal(history.at(-1).content.startsWith('13-'), true);
  assert.ok(history.every((turn) => turn.content.length <= 3000));
  assert.ok(history.every((turn) => ['user', 'assistant'].includes(turn.role)));
});

test('AI failures show service diagnostics or a useful timeout/network message', () => {
  assert.equal(assistantErrorMessage({ response: { data: { message: 'Ollama is unavailable.' } } }), 'Ollama is unavailable.');
  assert.equal(assistantErrorMessage({ response: { data: { detail: 'Configured Ollama model was not found.' } } }), 'Configured Ollama model was not found.');
  assert.match(assistantErrorMessage({ code: 'ECONNABORTED' }), /timed out.*Ollama/);
  assert.match(assistantErrorMessage(new Error('network down')), /could not reach.*AI service/);
});

test('assistant composer stays editable during requests while duplicate sends remain locked', async () => {
  const component = await readFile(new URL('../src/components/assistant/AIAssistant.jsx', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../src/components/assistant/AIAssistant.css', import.meta.url), 'utf8');
  const textarea = component.split(/\r?\n/).find((line) => line.includes('<textarea') && line.includes('id="assistant-question"'));
  assert.ok(textarea, 'assistant question textarea is rendered');
  assert.match(component, /assistant-compose-label/);
  assert.match(textarea, /value=\{question\}/);
  assert.match(textarea, /onChange=\{\(event\) => setQuestion\(event\.target\.value\)\}/);
  assert.doesNotMatch(textarea, /\b(?:disabled|readOnly|inert)=/);
  assert.match(styles, /\.assistant-compose\{display:flex;flex-direction:column;[^}]*width:100%/);
  assert.match(styles, /\.assistant-compose textarea\{[^}]*width:100%;min-width:0;min-height:80px;[^}]*box-sizing:border-box;resize:vertical/);
  assert.match(styles, /\.assistant-compose button\{display:block;width:100%/);
  assert.match(component, /disabled=\{busy \|\| !question\.trim\(\)\}/, 'Send enables for non-empty input');
  assert.match(component, /if \(!text \|\| busy\) return;/, 'submitting is still guarded while a request is active');
  assert.match(component, /api\.post\('\/ai\/chat'/, 'assistant submits through Express');
  assert.match(component, /timeout: AI_CHAT_TIMEOUT_MS/);
  assert.match(component, /message\.provider === 'ollama'/, 'local model is identified as AI output, not fallback');
});
