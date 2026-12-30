// Checks every source in index.json against a fake of its site (no network).
import assert from 'node:assert/strict';
import fs from 'node:fs';

const index = JSON.parse(fs.readFileSync(new URL('./index.json', import.meta.url)));
for (const s of index.sources) {
  const source = (await import(`./${s.file}`)).default;
  assert.equal(source.id, s.id);
  assert(source.baseUrl || source.configure, `${s.id}: baseUrl`);
  for (const k of ['name', 'popular', 'latest', 'search', 'novel', 'chapter']) assert(source[k], `${s.id}: ${k}`);
}

const md = (await import('./mangadex.js')).default;
const asked = [];
const manga = (contentRating) => ({ id: 'm1', attributes: { title: { en: 'Paper Lanterns' }, contentRating, tags: [] }, relationships: [] });
const chap = (id, n, extra = {}) => ({ id, attributes: { chapter: n, pages: 2, ...extra }, relationships: [{ type: 'scanlation_group', attributes: { name: 'Group' } }] });
let rating = 'safe';
md.ctx = {
  fetchJson: async (url) => {
    const u = new URL(url);
    asked.push(u);
    if (u.pathname === '/manga') return { data: [manga('safe')], total: 1 };
    if (u.pathname === '/manga/m1') return { data: manga(rating) };
    if (u.pathname === '/manga/m1/feed') return { data: [chap('a', '1'), chap('b', '1'), chap('c', '2', { externalUrl: 'https://example.com' })], total: 3 };
    return { baseUrl: 'https://img.example', chapter: { hash: 'h', data: ['1.png', '2.png'] } };
  },
};
for (const call of [md.popular(1), md.latest(1), md.search('lantern', 1)]) assert.equal((await call).novels[0].title, 'Paper Lanterns');
for (const u of asked) assert.deepEqual(u.searchParams.getAll('contentRating[]'), ['safe', 'suggestive']);
const n = await md.novel('m1');
assert.deepEqual(n.chapters.map((c) => c.title), ['Chapter 1 [Group]']); // duplicate and off-site chapters left out
for (rating of ['erotica', 'pornographic']) await assert.rejects(md.novel('m1'), /rated adult/);
assert.equal((await md.chapter('m1', 'a')).html, '<p><img src="https://img.example/data/h/1.png"></p><p><img src="https://img.example/data/h/2.png"></p>');
console.log('All sources passed');
