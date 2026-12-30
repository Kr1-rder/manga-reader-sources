// Pepper&Carrot by David Revoy (https://www.peppercarrot.com), licensed CC BY 4.0. English episodes.
const ID = 'peppercarrot';
const COVER = 'https://www.peppercarrot.com/0_sources/0ther/artworks/low-res/2016-02-24_vertical-cover_remake_by-David-Revoy.jpg';
const escapeAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const series = { id: ID, title: 'Pepper&Carrot', cover: COVER };

export default {
  id: ID,
  name: 'Pepper&Carrot',
  lang: 'en',
  baseUrl: 'https://www.peppercarrot.com',
  icon: 'https://www.peppercarrot.com/core/img/favicon.png',
  popular: async () => ({ novels: [series], hasNext: false }),
  latest: async () => ({ novels: [series], hasNext: false }),
  search: async (text) => ({ novels: /pepper|carrot/i.test(text) ? [series] : [], hasNext: false }),

  async novel() {
    const url = `${this.baseUrl}/en/webcomics/peppercarrot.html`;
    const $ = this.ctx.load(await this.ctx.fetchText(url));
    const chapters = $('figure.translated')
      .toArray()
      .map((f) => {
        const file = ($(f).find('a').attr('href') || '').split('/').pop();
        const caption = $(f).find('figcaption');
        return { id: file.replace(/\.html$/, ''), title: caption.find('a').text().trim(), date: /\d{4}-\d{2}-\d{2}/.exec(caption.text())?.[0] };
      })
      .filter((c) => c.id)
      .reverse(); // the page lists the newest first
    return {
      ...series,
      url,
      author: 'David Revoy',
      description: 'A free webcomic about a young witch and her cat. Art and story by David Revoy, licensed CC BY 4.0 (peppercarrot.com).',
      status: 'Ongoing',
      chapters,
    };
  },

  async chapter(novelId, episode) {
    const url = `${this.baseUrl}/en/webcomic/${episode}.html`;
    const $ = this.ctx.load(await this.ctx.fetchText(url));
    const pages = $('.webcomic-page img').toArray().map((i) => $(i).attr('src')).filter(Boolean);
    return { html: pages.map((s) => `<p><img src="${escapeAttr(s)}"></p>`).join(''), url };
  },
};
