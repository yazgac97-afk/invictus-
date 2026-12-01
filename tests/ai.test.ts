import 'fake-indexeddb/auto';
import { vi } from 'vitest';
const calls: any[] = [];
let reply: (req: any) => { status: number; text: string } = () => ({ status: 200, text: '{}' });
vi.mock('../src/core/platform', () => ({
  http: async (req: any) => { calls.push(req); const r = reply(req); if (req.onChunk && req.stream) req.onChunk(r.text); return r; },
  secretPresent: async () => true,
}));
import { ask, buildContext, AIError, listModels } from '../src/core/ai';
import { __setState, defaultState } from '../src/core/store';

const setup = (provider: any, model = 'm-1', stream = false) => { const s = defaultState('tr'); s.settings.ai = { ...s.settings.ai, provider, model, stream, endpoint: provider === 'ollama' ? '' : provider === 'compatible' ? 'https://x.test/v1' : '' }; __setState(s); calls.length = 0; return s; };

describe('AI providers (real request formats, mocked network)', () => {
  it('anthropic: headers, system prompt, placeholders, usage', async () => {
    setup('anthropic');
    reply = () => ({ status: 200, text: JSON.stringify({ content: [{ type: 'text', text: 'Merhaba' }], usage: { input_tokens: 11, output_tokens: 3 } }) });
    const r = await ask({ mode: 'socratic', purpose: 't', messages: [{ role: 'user', content: 'selam' }] });
    expect(r.text).toBe('Merhaba'); expect(r.inTok).toBe(11);
    const c = calls[0]; const body = JSON.parse(c.body);
    expect(c.url).toBe('https://api.anthropic.com/v1/messages');
    expect(c.headers['x-api-key']).toBe('{{SECRET:anthropic}}');
    expect(body.system).toMatch(/never diagnose/);
    expect(body.model).toBe('m-1');
  });
  it('anthropic streaming parses SSE deltas', async () => {
    setup('anthropic', 'm', true);
    reply = () => ({ status: 200, text: 'event: x\ndata: {"type":"message_start","message":{"usage":{"input_tokens":5}}}\n\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"Mer"}}\n\ndata: {"type":"content_block_delta","delta":{"type":"text_delta","text":"haba"}}\n\ndata: {"type":"message_delta","usage":{"output_tokens":2}}\n' });
    let last = '';
    const r = await ask({ mode: 'socratic', purpose: 't', messages: [{ role: 'user', content: 'selam' }], onDelta: (d) => (last = d) });
    expect(r.text).toBe('Merhaba'); expect(last).toBe('Merhaba'); expect(r.outTok).toBe(2);
  });
  it('openai uses max_completion_tokens and bearer placeholder', async () => {
    setup('openai');
    reply = () => ({ status: 200, text: JSON.stringify({ choices: [{ message: { content: 'ok' } }], usage: { prompt_tokens: 1, completion_tokens: 1 } }) });
    await ask({ mode: 'analyst', purpose: 't', messages: [{ role: 'user', content: 'x' }] });
    const body = JSON.parse(calls[0].body);
    expect(body.max_completion_tokens).toBeGreaterThan(0);
    expect(calls[0].headers.Authorization).toBe('Bearer {{SECRET:openai}}');
    expect(body.messages[0].role).toBe('system');
  });
  it('gemini maps roles and system instruction', async () => {
    setup('gemini', 'g-1');
    reply = () => ({ status: 200, text: JSON.stringify({ candidates: [{ content: { parts: [{ text: 'hi' }] } }], usageMetadata: { promptTokenCount: 2, candidatesTokenCount: 1 } }) });
    const r = await ask({ mode: 'professor', purpose: 't', messages: [{ role: 'user', content: 'a' }, { role: 'assistant', content: 'b' }, { role: 'user', content: 'c' }] });
    expect(r.text).toBe('hi');
    const body = JSON.parse(calls[0].body);
    expect(body.contents.map((x: any) => x.role)).toEqual(['user', 'model', 'user']);
    expect(calls[0].url).toContain('/models/g-1:generateContent');
  });
  it('ollama uses local endpoint without key', async () => {
    setup('ollama', 'llama');
    reply = () => ({ status: 200, text: JSON.stringify({ message: { content: 'yo' }, prompt_eval_count: 4, eval_count: 2 }) });
    const r = await ask({ mode: 'professor', purpose: 't', messages: [{ role: 'user', content: 'a' }] });
    expect(calls[0].url).toBe('http://localhost:11434/api/chat'); expect(r.outTok).toBe(2);
  });
  it('classifies errors and blocks crisis text before any request', async () => {
    setup('anthropic');
    reply = () => ({ status: 401, text: 'bad key' });
    await expect(ask({ mode: 'socratic', purpose: 't', messages: [{ role: 'user', content: 'x' }] })).rejects.toMatchObject({ kind: 'auth' });
    calls.length = 0;
    await expect(ask({ mode: 'socratic', purpose: 't', messages: [{ role: 'user', content: 'kendimi öldürmek istiyorum' }] })).rejects.toBeInstanceOf(AIError);
    expect(calls.length).toBe(0);
  });
  it('context respects permissions and logs what was sent', async () => {
    const s = setup('anthropic');
    s.checkins.push({ id: 'c', ts: Date.now(), values: { anxiety: 70 } });
    s.thoughts.push({ id: 't', ts: Date.now(), text: 'GİZLİ DÜŞÜNCE', distortions: [], evidenceFor: [], evidenceAgainst: [], unknown: [] });
    s.settings.context.thoughts = false;
    const ctx = buildContext();
    expect(ctx.text).toContain('anxiety=70'); expect(ctx.text).not.toContain('GİZLİ');
    reply = () => ({ status: 200, text: JSON.stringify({ content: [{ type: 'text', text: 'ok' }] }) });
    await ask({ mode: 'socratic', purpose: 'p', messages: [{ role: 'user', content: 'x' }] });
    expect(s.aiLog[s.aiLog.length - 1].contextKeys).toContain('checkins');
    expect(s.aiLog[s.aiLog.length - 1].contextKeys).not.toContain('thoughts');
  });
  it('lists real models from the provider', async () => {
    setup('gemini');
    reply = () => ({ status: 200, text: JSON.stringify({ models: [{ name: 'models/a', supportedGenerationMethods: ['generateContent'] }, { name: 'models/emb', supportedGenerationMethods: ['embedContent'] }] }) });
    expect(await listModels()).toEqual(['a']);
  });
});
