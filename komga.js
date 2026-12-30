// Komga (https://komga.org): your own comic server. Set its address and an API key in this source's settings
// (in Komga: your account > API keys). Use the server's network address, e.g. http://192.168.1.20:25600.
const PER_PAGE = 20;
const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const WEB_PICTURES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'];

export default {
  id: 'komga',
  name: 'Komga',
  lang: 'all',
  minInterval: 0,
  settings: {
    address: { label: 'Server address (network address, not localhost)', value: '' },
    apiKey: { label: 'API key', value: '', type: 'Password' },
  },

  configure({ address, apiKey }) {
    this.baseUrl = String(address || '').trim().replace(/\/+$/, '') || undefined;
    this.key = String(apiKey || '').trim();
    this.headers = { 'X-API-Key': this.key };
    this.imageHeaders = this.key ? { 'X-API-Key': this.key } : undefined;
  },

  async api(path) {
    if (!this.baseUrl || !this.key) throw new Error('Open the Komga source settings and enter the server address and API key.');
    return this.ctx.fetchJson(`${this.baseUrl}/api/v1/${path}`);
  },
  async list(extra, page) {
    const res = await this.api(`series?page=${page - 1}&size=${PER_PAGE}&${extra}`);
    return {
      novels: res.content.map((s) => ({ id: s.id, title: s.metadata.title || s.name, cover: `${this.baseUrl}/api/v1/series/${s.id}/thumbnail` })),
      hasNext: !res.last,
    };
  },
  popular(page) {
    return this.list('sort=metadata.titleSort,asc', page);
  },
  latest(page) {
    return this.list('sort=lastModified,desc', page);
  },
  search(text, page) {
    return this.list(`search=${encodeURIComponent(text)}`, page);
  },

  async novel(id) {
    const s = await this.api(`series/${id}`);
    const books = await this.api(`series/${id}/books?unpaged=true&sort=metadata.numberSort,asc`);
    const m = s.metadata;
    return {
      id,
      url: `${this.baseUrl}/series/${id}`,
      title: m.title || s.name,
      author: [...new Set((s.booksMetadata?.authors || []).map((a) => a.name))].join(', ') || undefined,
      cover: `${this.baseUrl}/api/v1/series/${id}/thumbnail`,
      description: m.summary || s.booksMetadata?.summary || undefined,
      genres: m.genres || [],
      status: m.status ? m.status[0] + m.status.slice(1).toLowerCase() : undefined,
      // EPUB books are text, not pictures, unless Komga marks them as picture books
      chapters: books.content
        .filter((b) => b.media.mediaProfile !== 'EPUB' || b.media.epubDivinaCompatible)
        .map((b) => ({ id: b.id, title: b.metadata.title || b.name, date: b.metadata.releaseDate || undefined })),
    };
  },

  async chapter(novelId, bookId) {
    const pages = await this.api(`books/${bookId}/pages`);
    const html = pages
      .map((p) => {
        const convert = WEB_PICTURES.includes(p.mediaType) ? '' : '?convert=png';
        return `<p><img src="${escapeAttr(`${this.baseUrl}/api/v1/books/${bookId}/pages/${p.number}${convert}`)}"></p>`;
      })
      .join('');
    return { html, url: `${this.baseUrl}/book/${bookId}` };
  },
};
