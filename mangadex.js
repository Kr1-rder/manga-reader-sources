// MangaDex, through its public API (https://api.mangadex.org/docs/). English chapters only.
// Adult titles are left out: only the "safe" and "suggestive" content ratings are requested or opened.
// MangaDex asks apps to credit the scanlation group and to carry no ads.

const API = 'https://api.mangadex.org';
const RATINGS = ['safe', 'suggestive'];
const PER_PAGE = 20;

const query = (params) =>
  Object.entries(params)
    .flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [`${k}[]`, x]) : [[k, v]]))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
const pick = (map) => map?.en || map?.['ja-ro'] || Object.values(map || {})[0] || '';
const rel = (item, type) => (item.relationships || []).filter((r) => r.type === type);
const coverOf = (m) => {
  const file = rel(m, 'cover_art')[0]?.attributes?.fileName;
  return file ? `https://uploads.mangadex.org/covers/${m.id}/${file}.512.jpg` : undefined;
};
const titleOf = (m) => pick(m.attributes.title) || 'Untitled';

export default {
  id: 'mangadex',
  name: 'MangaDex',
  lang: 'en',
  baseUrl: 'https://mangadex.org',
  icon: 'https://mangadex.org/favicon.ico',
  minInterval: 400,
  expiringImages: true, // page links from at-home/server stop working after a while

  async list(extra, page) {
    const res = await this.ctx.fetchJson(`${API}/manga?${query({
      limit: PER_PAGE,
      offset: (page - 1) * PER_PAGE,
      contentRating: RATINGS,
      availableTranslatedLanguage: ['en'],
      includes: ['cover_art'],
      hasAvailableChapters: 'true',
    })}&${extra}`);
    return {
      novels: (res.data || []).map((m) => ({ id: m.id, title: titleOf(m), cover: coverOf(m) })),
      hasNext: page * PER_PAGE < (res.total || 0),
    };
  },
  popular(page) {
    return this.list('order[followedCount]=desc', page);
  },
  latest(page) {
    return this.list('order[latestUploadedChapter]=desc', page);
  },
  search(text, page) {
    return this.list(`title=${encodeURIComponent(text)}&order[relevance]=desc`, page);
  },

  async chapters(id) {
    const all = [];
    for (let offset = 0; ; offset += 500) {
      const res = await this.ctx.fetchJson(`${API}/manga/${id}/feed?${query({
        limit: 500,
        offset,
        translatedLanguage: ['en'],
        contentRating: RATINGS,
        includes: ['scanlation_group'],
      })}&order[volume]=asc&order[chapter]=asc`);
      all.push(...(res.data || []));
      if (offset + 500 >= (res.total || 0)) break;
    }
    // Chapters hosted elsewhere have no pages here; several groups may have done the same one (keep the first).
    const seen = new Set();
    return all
      .filter((c) => !c.attributes.externalUrl && c.attributes.pages > 0)
      .filter((c) => {
        const n = c.attributes.chapter;
        if (n == null) return true;
        if (seen.has(n)) return false;
        seen.add(n);
        return true;
      })
      .map((c) => {
        const a = c.attributes;
        const group = rel(c, 'scanlation_group').map((g) => g.attributes?.name).filter(Boolean).join(', ');
        const name = [a.chapter != null ? `Chapter ${a.chapter}` : 'Oneshot', a.title].filter(Boolean).join(' - ');
        return { id: c.id, title: group ? `${name} [${group}]` : name, date: a.publishAt?.slice(0, 10) };
      });
  },

  async novel(id) {
    const { data: m } = await this.ctx.fetchJson(`${API}/manga/${id}?${query({ includes: ['cover_art', 'author'] })}`);
    const a = m.attributes;
    if (!RATINGS.includes(a.contentRating)) throw new Error('This title is rated adult, so this source doesn’t open it.');
    return {
      id,
      url: `${this.baseUrl}/title/${id}`,
      title: titleOf(m),
      author: rel(m, 'author').map((x) => x.attributes?.name).filter(Boolean).join(', ') || undefined,
      cover: coverOf(m),
      description: pick(a.description) || undefined,
      genres: (a.tags || []).map((t) => pick(t.attributes.name)).filter(Boolean),
      status: a.status ? a.status[0].toUpperCase() + a.status.slice(1) : undefined,
      chapters: await this.chapters(id),
    };
  },

  async chapter(novelId, chapterId) {
    const res = await this.ctx.fetchJson(`${API}/at-home/server/${chapterId}`);
    const files = res.chapter?.data || [];
    if (!files.length) throw new Error('MangaDex has no pages for this chapter.');
    const html = files.map((f) => `<p><img src="${encodeURI(`${res.baseUrl}/data/${res.chapter.hash}/${f}`).replace(/"/g, '%22')}"></p>`).join('');
    return { html, url: `${this.baseUrl}/chapter/${chapterId}` };
  },
};
