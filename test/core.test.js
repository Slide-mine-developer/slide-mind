const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { writeAtomic } = require('../features.js');
const ai = require('../ai.js');

const reply = (obj) => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }) });

test('writeAtomic заменяет файл и не оставляет .tmp', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sm-')), 'a.json');
  writeAtomic(f, 'old'); writeAtomic(f, 'new');
  assert.equal(fs.readFileSync(f, 'utf8'), 'new');
  assert.ok(!fs.existsSync(f + '.tmp'));
});

test('промпт: формат JSON идёт прямо перед шаблоном, есть таймаут', async () => {
  let opts;
  global.fetch = async (_u, o) => { opts = o; return reply({ title: 't', sections: [] }); };
  await ai.generateWithAI('k', { topic: 'x', kind: 'slides', count: 3 });
  const prompt = JSON.parse(opts.body).contents[0].parts[0].text;
  assert.match(prompt, /Return ONLY JSON in this format:\n\{"title"/);
  assert.ok(opts.signal);
});

test('карточки обрезают длинный текст для Groq', async () => {
  let body;
  global.fetch = async (_u, o) => { body = o.body; return { ok: true, json: async () => ({ choices: [{ message: { content: '{"cards":[]}' } }] }) }; };
  await ai.generateCards('k', { source: 'я'.repeat(50000), count: 5, provider: 'groq' });
  assert.ok(body.length < 9000);
});

test('таймаут не запускает цепочку повторов', async () => {
  let n = 0;
  global.fetch = async () => { n++; throw new DOMException('t', 'TimeoutError'); };
  await assert.rejects(ai.generateCards('k', { topic: 'x', count: 1 }));
  assert.equal(n, 1);
});
