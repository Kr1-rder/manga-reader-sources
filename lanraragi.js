// LANraragi (https://github.com/Difegue/LANraragi): your own archive server. Set its address and, if your
// server asks for one, the API key. Each archive shows as a series with one chapter.
const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const tagsOf = (a, name) => (a.tags || '').split(',').map((t) => t.trim()).filter((t) => t.startsWith(`${name}:`)).map((t) => t.slice(name.length + 1));

export default {
  id: 'lanraragi',
  name: 'LANraragi',
  lang: 'all',
  minInterval: 0,
  settings: {
    address: { label: 'Server address (network address, not localhost)', value: '' },
    apiKey: { label: 'API key (leave empty if none)', value: '', type: 'Password' },
  },

  configure({ address, apiKey }) {
    this.baseUrl = String(address || '').trim().replace(/\/+$/, '') || undefined;
    const key = String(apiKey || '').trim();
    const auth = key ? { Authorization: `Bearer ${btoa(String.fromCharCode(...new TextEncoder().encode(key)))}` } : {};
    this.headers = auth;
    this.imageHeaders = key ? auth : undefined;
  },

  async api(path) {
    if (!this.baseUrl) throw new Error('Open the LANraragi source settings and enter the server address.');
    return this.ctx.fetchJson(`${this.baseUrl}/api/${path}`);
  },
  async pages(id) {
    const { pages } = await this.api(`archives/${id}/files`);
    return pages.map((p) => this.baseUrl + p.replace(/^\./, ''));
  },
  // (the server's thumbnails arrive labelled as downloads, which the app won't show: use the first page)
  async cover(id) {
    return (await this.pages(id))[0];
  },
  async list(extra, page) {
    // the server decides the page size, so ask where each page starts
    const size = this.pageSize || (this.pageSize = (await this.api('info')).archives_per_page || 100);
    const start = (page - 1) * size;
    const res = await this.api(`search?start=${start}&${extra}`);
    return {
      novels: res.data.map((a) => ({ id: a.arcid, title: a.title })),
      hasNext: start + res.data.length < res.recordsFiltered,
    };
  },
  popular(page) {
    return this.list('sortby=title&order=asc', page);
  },
  latest(page) {
    return this.list('sortby=date_added&order=desc', page);
  },
  search(text, page) {
    return this.list(`filter=${encodeURIComponent(text)}&sortby=title&order=asc`, page);
  },

  async novel(id) {
    const a = await this.api(`archives/${id}/metadata`);
    return {
      id,
      url: `${this.baseUrl}/reader?id=${id}`,
      title: a.title,
      author: tagsOf(a, 'artist').join(', ') || undefined,
      cover: await this.cover(id),
      description: a.summary || undefined,
      genres: (a.tags || '').split(',').map((t) => t.trim()).filter((t) => t && !/^(date_added|source|artist):/.test(t)),
      chapters: [{ id, title: a.title }],
    };
  },

  async chapter(novelId, id) {
    const html = (await this.pages(id)).map((p) => `<p><img src="${escapeAttr(p)}"></p>`).join('');
    return { html, url: `${this.baseUrl}/reader?id=${id}` };
  },
};
