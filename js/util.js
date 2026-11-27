// Utilitas bersama (situs publik + panel admin)
const U = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const GAS = () => (window.CFG && CFG.GAS_URL) || '';

  async function call(url, opt) {
    if (!/^https:\/\/script\.google\.com\//.test(url.split('?')[0])) throw new Error('GAS_URL belum diisi di js/config.js');
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
    try {
      const r = await fetch(url, { ...opt, signal: ctl.signal });
      const j = await r.json();
      if (!j.success) throw new Error(j.message || 'Terjadi kesalahan.');
      return j;
    } catch (e) {
      throw new Error(e.name === 'AbortError' ? 'Koneksi lambat. Silakan coba lagi.' : e.name === 'TypeError' ? 'Tidak dapat terhubung ke server.' : e.message);
    } finally { clearTimeout(t); }
  }
  const api = {
    get: async (a, p = {}) => {
      const u = GAS() + '?' + new URLSearchParams({ action: a, ...p });
      try { return await call(u); } catch (e) { if (/terhubung/.test(e.message)) return call(u); throw e; }   // 1x ulang bila jaringan putus
    },
    post: body => call(GAS(), { method: 'POST', body: JSON.stringify(body) }),
    // Tampilkan cache lokal seketika, lalu perbarui bila data di server berbeda
    swr(a, p, cb, onErr) {
      const k = 'pk:' + a + JSON.stringify(p); let old = null;
      try { old = localStorage.getItem(k); if (old) cb(JSON.parse(old).data); } catch (e) { old = null; }
      api.get(a, p).then(r => {
        const s = JSON.stringify(r);
        if (s !== old) { try { localStorage.setItem(k, s); } catch (e) {} cb(r.data); }
      }).catch(e => { if (!old && onErr) onErr(e); });
    }
  };

  // Foto Drive → lh3 dengan ukuran (hemat data). Hanya https.
  const img = (u, w) => {
    u = String(u || ''); if (!/^https:\/\//.test(u)) return '';
    const m = u.match(/lh3\.googleusercontent\.com\/d\/([\w-]+)/) || u.match(/drive\.google\.com\/(?:uc\?[^#]*id=|file\/d\/|thumbnail\?id=)([\w-]+)/);
    return m ? `https://lh3.googleusercontent.com/d/${m[1]}=w${w || 800}` : u;
  };
  const fmtTgl = s => {
    const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : String(s || '');
  };
  const today = () => new Date().toLocaleDateString('sv-SE');
  const lines = s => String(s || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
  const mapSrc = v => {
    const m = String(v || '').match(/src=["']([^"']+)["']/i), u = (m ? m[1] : String(v || '')).trim().replace(/&amp;/g, '&');
    return /^https:\/\/www\.google\.com\/maps\/embed/.test(u) ? u : '';
  };

  // Sanitizer HTML berbasis whitelist (untuk isi berita)
  const OK = { P: [], BR: [], B: [], STRONG: [], I: [], EM: [], U: [], H2: [], H3: [], UL: [], OL: [], LI: [], BLOCKQUOTE: [], DIV: [], SPAN: [], A: ['href'] };
  function sanitize(html) {
    const d = new DOMParser().parseFromString('<body>' + html, 'text/html');
    (function walk(n) {
      [...n.childNodes].forEach(c => {
        if (c.nodeType === 3) return;
        if (c.nodeType !== 1) return c.remove();
        walk(c);
        const t = c.tagName;
        if (!(t in OK)) return /^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|FORM|SVG|MATH|LINK|META)$/.test(t) ? c.remove() : c.replaceWith(...c.childNodes);
        [...c.attributes].forEach(a => { if (!OK[t].includes(a.name)) c.removeAttribute(a.name); });
        if (t === 'A') {
          if (/^(https?:|mailto:|tel:)/i.test(c.getAttribute('href') || '')) { c.target = '_blank'; c.rel = 'noopener noreferrer'; } else c.removeAttribute('href');
        }
      });
    })(d.body);
    return d.body.innerHTML;
  }
  // Isi lama berupa teks polos → paragraf; isi baru berupa HTML → disanitasi
  const rich = s => /<\w+[^>]*>/.test(s || '')
    ? sanitize(s)
    : esc(s).split(/\n{2,}/).map(p => '<p>' + p.replace(/\n/g, '<br>') + '</p>').join('');

  let tt;
  const toast = (m, err) => {
    const t = $('#toast'); if (!t) return;
    t.textContent = m; t.className = 'toast show' + (err ? ' error' : '');
    clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 3500);
  };
  const theme = () => {
    const b = $('#themeBtn'); if (!b) return;
    b.addEventListener('click', () => {
      const n = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = n; try { localStorage.setItem('theme', n); } catch (e) {}
    });
  };
  return { $, esc, api, img, fmtTgl, today, lines, mapSrc, sanitize, rich, toast, theme };
})();
