// Digital Comic Museum (https://digitalcomicmuseum.com): public-domain comics from the golden age.
// NOT TESTED against the real site, which puts a browser check in front of its pages. Page layout taken
// from the Keiyoushi extension (https://github.com/keiyoushi/extensions-source, Apache-2.0).
const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export default {
  id: 'digitalcomicmuseum',
  name: 'Digital Comic Museum',
  lang: 'en',
  baseUrl: 'https://digitalcomicmuseum.com',
  minInterval: 1000,

  path(href) {
    const u = new URL(href, `${this.baseUrl}/`);
    return `${u.pathname.slice(1)}${u.search}`;
  },
  async page(path) {
    return this.ctx.load(await this.ctx.fetchText(`${this.baseUrl}/${path}`));
  },
  async stats(act, page) {
    const $ = await this.page(`stats.php?ACT=${act}&start=${(page - 1) * 100}&limit=100`);
    const novels = $('tbody > .mainrow')
      .toArray()
      .map((row) => {
        const link = $(row).find('a').first();
        const img = $(row).find('img').first().attr('src');
        return { id: this.path(link.attr('href') || ''), title: link.text().trim(), cover: img ? this.ctx.abs(img, `${this.baseUrl}/`) : undefined };
      })
      .filter((n) => n.id && n.title);
    return { novels, hasNext: $('img[alt=Next]').length > 0 };
  },
  popular(page) {
    return this.stats('topdl', page);
  },
  latest(page) {
    return this.stats('latest', page);
  },
  async search(text) {
    const res = await this.ctx.request(`${this.baseUrl}/index.php?ACT=dosearch`, { method: 'POST', body: `terms=${encodeURIComponent(text)}`, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
    const $ = this.ctx.load(await res.text());
    const novels = $('#search-results tbody > tr')
      .toArray()
      .map((row) => $(row).find('td > a').first())
      .filter((a) => a.attr('href'))
      .map((a) => ({ id: this.path(a.attr('href')), title: a.text().trim() }));
    return { novels, hasNext: false };
  },

  async novel(id) {
    const $ = await this.page(id);
    const boxes = $('.tableborder');
    const first = boxes.first();
    const reader = first.find('.tablefooter a').first().attr('href');
    const title = first.find('#catname').text().trim();
    const description = boxes.filter((_, b) => $(b).find('#catname').text().trim() === 'Description').find('table').text().trim();
    const cover = first.find('table img').first().attr('src');
    return {
      id,
      url: `${this.baseUrl}/${id}`,
      title,
      cover: cover ? this.ctx.abs(cover, `${this.baseUrl}/`) : undefined,
      description: description || undefined,
      chapters: reader ? [{ id: this.path(reader), title }] : [],
    };
  },

  async chapter(novelId, readerPath) {
    const $ = await this.page(readerPath);
    const links = $('.reader-page-list a.reader-page-link').toArray().map((a) => this.path($(a).attr('href')));
    if (!links.length) throw new Error('No pages found. The site may want you to sign in: open this page in your browser.');
    const pictures = [];
    for (const link of links) {
      const src = (await this.page(link))('img.reader-page-image').attr('src');
      if (src) pictures.push(this.ctx.abs(src, `${this.baseUrl}/`));
    }
    return { html: pictures.map((s) => `<p><img src="${escapeAttr(s)}"></p>`).join(''), url: `${this.baseUrl}/${readerPath}` };
  },
};
