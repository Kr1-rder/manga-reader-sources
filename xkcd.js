// xkcd by Randall Munroe (https://xkcd.com), licensed CC BY-NC 2.5: free to read, not for commercial use.
// Each year is a "series"; the hover text shows under the comic.
const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export default {
  id: 'xkcd',
  name: 'xkcd',
  lang: 'en',
  baseUrl: 'https://xkcd.com',
  icon: 'https://xkcd.com/s/919f27.ico',

  async archive() {
    const $ = this.ctx.load(await this.ctx.fetchText(`${this.baseUrl}/archive/`));
    return $('#middleContainer > a')
      .toArray()
      .map((a) => {
        const id = ($(a).attr('href') || '').replace(/\//g, '');
        const [y, m, d] = ($(a).attr('title') || '').split('-');
        return { id, title: `${id}: ${$(a).text().trim()}`, year: y, date: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` };
      });
  },
  async years() {
    const years = [...new Set((await this.archive()).map((c) => c.year))].sort().reverse();
    return years.map((y) => ({ id: y, title: `xkcd ${y}` }));
  },
  async popular() {
    return { novels: await this.years(), hasNext: false };
  },
  latest() {
    return this.popular();
  },
  async search(text) {
    return { novels: (await this.years()).filter((y) => y.title.includes(text.trim())), hasNext: false };
  },

  async novel(year) {
    const chapters = (await this.archive())
      .filter((c) => c.year === year)
      .sort((a, b) => Number(a.id) - Number(b.id))
      .map(({ id, title, date }) => ({ id, title, date }));
    return {
      id: year,
      url: `${this.baseUrl}/archive/`,
      title: `xkcd ${year}`,
      author: 'Randall Munroe',
      description: 'A webcomic of romance, sarcasm, math and language. By Randall Munroe, xkcd.com, licensed CC BY-NC 2.5.',
      chapters,
    };
  },

  async chapter(year, number) {
    const c = await this.ctx.fetchJson(`${this.baseUrl}/${number}/info.0.json`);
    const html = `<p><img src="${escapeHtml(c.img)}"></p>${c.alt ? `<figcaption>${escapeHtml(c.alt)}</figcaption>` : ''}`;
    return { html, url: `${this.baseUrl}/${number}/` };
  },
};
