// Situs publik UPTD Puskesmas Sidorejo — vanilla JS, data dari GAS REST API
(() => {
  'use strict';
  const { $, esc, api, img, fmtTgl, today, lines, mapSrc, rich, toast } = U;
  const NAV = [['/', 'Beranda'], ['/profil', 'Profil'], ['/nakes', 'Tenaga Kesehatan'], ['/jadwal', 'Jadwal'], ['/berita', 'Berita'], ['/galeri', 'Galeri'], ['/pengumuman', 'Pengumuman'], ['/kontak', 'Kontak']];
  const page = $('#page');
  let B = null, tok = 0, cur = '';
  const mem = new Map();   // cache sesi untuk berita

  const waLink = n => { n = String(n || '').replace(/\D/g, ''); if (!n) return ''; if (n[0] === '0') n = '62' + n.slice(1); return 'https://wa.me/' + n; };
  const sk = (n = 3) => `<div class="grid">${'<div class="sk"></div>'.repeat(n)}</div>`;
  const empty = t => `<div class="empty">${t}</div>`;
  const head = (k, t, extra = '') => `<div class="sec-h"><div><span class="kicker">${k}</span><h2>${t}</h2></div>${extra}</div>`;
  const activeAnn = () => B.pengumuman.filter(a => (!a.tanggal_mulai || a.tanggal_mulai <= today()) && (!a.tanggal_selesai || a.tanggal_selesai >= today()));
  const initials = n => String(n).replace(/^(dr|drg|ns|apt)\.?\s+/i, '').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();

  // ---------- Komponen kartu ----------
  const cBerita = b => `<a class="card news" href="#/berita/${esc(b.slug)}">${b.thumbnail_url ? `<img loading="lazy" decoding="async" src="${esc(img(b.thumbnail_url, 600))}" alt="">` : '<div class="ph">📰</div>'}<div class="cb"><span class="chip">${esc(b.kategori || 'Umum')}</span><h3>${esc(b.judul)}</h3><p>${esc(b.cuplikan)}</p><small>${fmtTgl(b.tanggal)}</small></div></a>`;
  const cAnn = a => `<details class="card ann"><summary><h3>${esc(a.judul)}</h3><small>${fmtTgl(a.tanggal_mulai)}${a.tanggal_selesai ? ' — ' + fmtTgl(a.tanggal_selesai) : ''}</small></summary><div class="prose">${rich(a.isi)}</div></details>`;

  // ---------- Halaman ----------
  const pages = {
    '/': () => {
      const p = B.profil, ann = activeAnn().slice(0, 3), poli = new Set(B.jadwal.map(j => j.nama_poli)).size;
      const sejarah = String(p.sejarah || '');
      return `<section class="hero"><div><span class="kicker">✚ ${esc(CFG.WILAYAH)}</span><h1>${esc(p.nama_puskesmas || CFG.NAMA)}</h1>
        <p class="lead">${esc(p.tagline || 'Melayani dengan ramah, cepat, dan bermutu untuk kesehatan masyarakat.')}</p>
        <div class="hero-act"><a class="btn" href="#/jadwal">📅 Jadwal Pelayanan</a><a class="btn btn-o" href="#/kontak">Hubungi Kami</a></div></div>
        <div class="hero-vis">${p.banner_url ? `<img src="${esc(img(p.banner_url, 1000))}" alt="${esc(p.nama_puskesmas)}" fetchpriority="high" decoding="async">` : '✚'}</div></section>
        <div class="stats"><div class="stat"><b>${B.nakes.length}</b><span>Tenaga Kesehatan</span></div><div class="stat"><b>${poli}</b><span>Unit / Poli Layanan</span></div><div class="stat"><b style="font-size:1rem">${esc(p.jam_buka || '—')}</b><span>Jam Pelayanan</span></div></div>
        <div class="quick"><a href="#/jadwal"><i>📅</i>Jadwal Poli</a><a href="#/nakes"><i>🩺</i>Tenaga Kesehatan</a><a href="#/pengumuman"><i>📢</i>Pengumuman</a><a href="#/kontak"><i>📍</i>Lokasi & Kontak</a></div>
        <section class="sec">${head('Info Terkini', 'Pengumuman', '<a class="btn btn-o btn-sm" href="#/pengumuman">Lihat semua →</a>')}<div class="grid">${ann.length ? ann.map(cAnn).join('') : empty('Belum ada pengumuman aktif.')}</div></section>
        ${sejarah ? `<section class="sec"><div class="card box"><span class="kicker">Tentang Kami</span><h2>Mengenal ${esc(p.nama_puskesmas || CFG.NAMA)}</h2><p class="mut">${esc(sejarah.slice(0, 280))}${sejarah.length > 280 ? '…' : ''}</p><a class="btn btn-o btn-sm" href="#/profil">Selengkapnya →</a></div></section>` : ''}
        <section class="sec">${head('Edukasi Warga', 'Berita & Artikel Kesehatan', '<a class="btn btn-o btn-sm" href="#/berita">Semua berita →</a>')}<div class="grid">${B.berita.slice(0, 3).length ? B.berita.slice(0, 3).map(cBerita).join('') : empty('Belum ada berita.')}</div></section>`;
    },
    '/profil': () => {
      const p = B.profil, m = mapSrc(p.embed_maps), li = s => `<ul class="list">${lines(s).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
      return `<section class="sec">${head('Tentang Kami', 'Profil ' + esc(p.nama_puskesmas || CFG.NAMA))}
        <div class="two"><div class="card box"><h3>Sejarah</h3><div class="prose">${rich(p.sejarah || 'Belum diisi.')}</div></div>
        <div><div class="card box" style="margin-bottom:1rem"><h3>Visi</h3><p class="mut">${esc(p.visi || '—')}</p><h3>Misi</h3>${li(p.misi)}</div>
        ${lines(p.nilai).length ? `<div class="card box"><h3>Nilai-nilai</h3>${li(p.nilai)}</div>` : ''}</div></div></section>
        <section class="sec"><div class="two"><div class="card box"><h3>Informasi</h3>
        <div class="row"><i>📍</i><div><b>Alamat</b><p>${esc(p.alamat || '—')}</p></div></div><div class="row"><i>📞</i><div><b>Telepon</b><p>${esc(p.telp || B.kontak.telepon || '—')}</p></div></div><div class="row"><i>🕒</i><div><b>Jam Operasional</b><p>${esc(p.jam_buka || '—')}</p></div></div></div>
        <div class="map">${m ? `<iframe src="${esc(m)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Peta lokasi"></iframe>` : empty('Peta belum dipasang.')}</div></div></section>`;
    },
    '/nakes': () => `<section class="sec">${head('Tim Kami', 'Tenaga Kesehatan')}<div class="grid">${B.nakes.length ? B.nakes.map(n => `<div class="card dokter">${n.foto_url ? `<img class="avatar" loading="lazy" decoding="async" src="${esc(img(n.foto_url, 300))}" alt="${esc(n.nama)}">` : `<div class="avatar">${esc(initials(n.nama))}</div>`}<h3>${esc(n.nama)}</h3><p><b>${esc(n.jabatan)}</b></p><p>${esc(n.spesialisasi || '')}</p></div>`).join('') : empty('Data tenaga kesehatan belum tersedia.')}</div></section>`,
    '/jadwal': () => `<section class="sec">${head('Layanan', 'Jadwal Pelayanan')}${B.jadwal.length ? `<table class="tbl"><thead><tr><th>Poli / Layanan</th><th>Hari</th><th>Jam</th><th>Keterangan</th></tr></thead><tbody>${B.jadwal.map(j => `<tr><td data-l="Poli"><b>${esc(j.nama_poli)}</b></td><td data-l="Hari">${esc(j.hari)}</td><td data-l="Jam">${esc(j.jam_buka)} – ${esc(j.jam_tutup)} WIB</td><td data-l="Keterangan">${esc(j.keterangan || '—')}</td></tr>`).join('')}</tbody></table>` : empty('Jadwal pelayanan belum tersedia.')}</section>`,
    '/pengumuman': () => { const a = activeAnn(); return `<section class="sec">${head('Informasi Resmi', 'Pengumuman')}<div class="grid">${a.length ? a.map(cAnn).join('') : empty('Belum ada pengumuman aktif saat ini.')}</div></section>`; },
    '/kontak': () => {
      const p = B.profil, k = B.kontak, m = mapSrc(p.embed_maps), wa = waLink(k.whatsapp), tel = String(k.telepon || p.telp || '');
      const r = (i, t, v) => v ? `<div class="row"><i>${i}</i><div><b>${t}</b><p>${v}</p></div></div>` : '';
      return `<section class="sec">${head('Kami Siap Membantu', 'Hubungi Kami')}<div class="two"><div class="card box">
        ${r('📍', 'Alamat', esc(p.alamat))}${r('📞', 'Telepon', tel ? `<a href="tel:${esc(tel.replace(/[^\d+]/g, ''))}">${esc(tel)}</a>` : '')}${r('✉️', 'Email', k.email ? `<a href="mailto:${esc(k.email)}">${esc(k.email)}</a>` : '')}${r('🕒', 'Jam Operasional', esc(p.jam_buka))}${r('📷', 'Instagram', esc(k.instagram))}${r('👍', 'Facebook', esc(k.facebook))}
        <div class="hero-act">${wa ? `<a class="btn btn-wa" href="${esc(wa)}" target="_blank" rel="noopener">💬 Chat WhatsApp</a>` : ''}${p.alamat ? `<a class="btn btn-o" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((p.nama_puskesmas || '') + ' ' + p.alamat)}">🧭 Petunjuk arah</a>` : ''}</div></div>
        <div class="map">${m ? `<iframe src="${esc(m)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Peta lokasi"></iframe>` : empty('Peta belum dipasang.')}</div></div></section>`;
    }
  };

  // ---------- Berita (daftar, cari, halaman) ----------
  const bst = { q: '', page: 1 };
  async function berita(my) {
    page.innerHTML = `<section class="sec">${head('Edukasi Warga', 'Berita & Artikel Kesehatan')}<form class="search" id="bf" role="search"><input id="bq" type="search" placeholder="Cari berita kesehatan…" aria-label="Cari berita" value="${esc(bst.q)}"><button class="btn">Cari</button></form><div id="bl">${sk(6)}</div><div class="pager" id="bp"></div></section>`;
    const run = async () => {
      const key = JSON.stringify(bst); let r = mem.get(key);
      try { if (!r) { r = (await api.get('getBerita', { q: bst.q, page: bst.page })).data; mem.set(key, r); } } catch (e) { if (my === tok) $('#bl').innerHTML = empty(esc(e.message) + ' <button class="btn btn-sm" id="rt">Coba lagi</button>'); $('#rt')?.addEventListener('click', run); return; }
      if (my !== tok) return;
      $('#bl').innerHTML = `<div class="grid">${r.items.length ? r.items.map(cBerita).join('') : empty('Berita tidak ditemukan' + (bst.q ? ` untuk “${esc(bst.q)}”` : '') + '.')}</div>`;
      $('#bp').innerHTML = r.pages > 1 ? `<button class="btn btn-o btn-sm" ${r.page <= 1 ? 'disabled' : ''} data-p="${r.page - 1}">← Sebelumnya</button><span class="mut">Hal. ${r.page} / ${r.pages}</span><button class="btn btn-o btn-sm" ${r.page >= r.pages ? 'disabled' : ''} data-p="${r.page + 1}">Berikutnya →</button>` : '';
    };
    $('#bf').addEventListener('submit', e => { e.preventDefault(); bst.q = $('#bq').value.trim().toLowerCase(); bst.page = 1; $('#bl').innerHTML = sk(6); run(); });
    $('#bp').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) { bst.page = +b.dataset.p; $('#bl').innerHTML = sk(6); run(); scrollTo(0, 0); } });
    run();
  }
  async function detail(slug, my) {
    page.innerHTML = `<div class="art"><a class="back" href="#/berita">← Kembali ke berita</a><div class="sk" style="min-height:300px"></div></div>`;
    let b = mem.get('d:' + slug);
    try { if (!b) { b = (await api.get('getBeritaDetail', { slug })).data; mem.set('d:' + slug, b); } }
    catch (e) { if (my === tok) page.innerHTML = `<div class="art"><a class="back" href="#/berita">← Kembali ke berita</a>${empty(esc(e.message))}</div>`; return; }
    if (my !== tok) return;
    document.title = b.judul + ' — ' + (B.profil.nama_puskesmas || CFG.NAMA);
    page.innerHTML = `<article class="art"><a class="back" href="#/berita">← Kembali ke berita</a><span class="chip">${esc(b.kategori || 'Umum')}</span><h1>${esc(b.judul)}</h1><p class="mut">${fmtTgl(b.tanggal)} · ${esc(b.penulis || 'Admin')}</p>
      ${b.thumbnail_url ? `<img class="cover" src="${esc(img(b.thumbnail_url, 1200))}" alt="" fetchpriority="high">` : ''}<div class="prose">${rich(b.isi)}</div>
      <div class="hero-act"><button class="btn btn-o btn-sm" id="share">🔗 Bagikan</button></div></article>`;
    $('#share').addEventListener('click', async () => {
      try { if (navigator.share) await navigator.share({ title: b.judul, url: location.href }); else { await navigator.clipboard.writeText(location.href); toast('Link disalin.'); } } catch (e) {}
    });
  }

  // ---------- Galeri + lightbox ----------
  let gList = [], gi = 0;
  function galeri() {
    const cats = [...new Set(B.galeri.map(g => g.kategori).filter(Boolean))];
    page.innerHTML = `<section class="sec">${head('Dokumentasi', 'Galeri Kegiatan')}${cats.length ? `<div class="chips" id="gc"><button class="on" data-k="">Semua</button>${cats.map(c => `<button data-k="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}<div class="gal" id="gg"></div></section>`;
    const draw = k => {
      gList = k ? B.galeri.filter(g => g.kategori === k) : B.galeri;
      $('#gg').innerHTML = gList.length ? gList.map((g, i) => `<button data-i="${i}" aria-label="${esc(g.judul)}"><img loading="lazy" decoding="async" src="${esc(img(g.foto_url, 400))}" alt="${esc(g.judul)}"></button>`).join('') : empty('Belum ada foto.');
    };
    draw('');
    $('#gc')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#gc button').forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.k); });
    $('#gg').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) lb(+b.dataset.i); });
  }
  const L = $('#lb');
  function lb(i) {
    if (!gList.length) return; gi = (i + gList.length) % gList.length; const g = gList[gi];
    $('img', L).src = img(g.foto_url, 1600); $('img', L).alt = g.judul;
    $('p', L).textContent = g.judul + (g.keterangan ? ' — ' + g.keterangan : ''); L.hidden = false; document.body.style.overflow = 'hidden';
  }
  const lbClose = () => { L.hidden = true; document.body.style.overflow = ''; };
  $('.x', L).onclick = lbClose; $('.pv', L).onclick = () => lb(gi - 1); $('.nx', L).onclick = () => lb(gi + 1);
  L.addEventListener('click', e => { if (e.target === L) lbClose(); });
  addEventListener('keydown', e => { if (L.hidden) return; if (e.key === 'Escape') lbClose(); if (e.key === 'ArrowLeft') lb(gi - 1); if (e.key === 'ArrowRight') lb(gi + 1); });

  // ---------- Router ----------
  const TITLES = { '/profil': 'Profil', '/nakes': 'Tenaga Kesehatan', '/jadwal': 'Jadwal Pelayanan', '/berita': 'Berita', '/galeri': 'Galeri', '/pengumuman': 'Pengumuman', '/kontak': 'Kontak' };
  function route(keepScroll) {
    const h = location.hash.slice(1) || '/', my = ++tok; cur = h;
    $('#navLinks').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false');
    document.querySelectorAll('#navLinks a').forEach(a => a.classList.toggle('on', a.dataset.r === h || (h.startsWith('/berita') && a.dataset.r === '/berita')));
    const name = B.profil.nama_puskesmas || CFG.NAMA;
    document.title = (TITLES[h] ? TITLES[h] + ' — ' : '') + name;
    if (!keepScroll) scrollTo(0, 0);
    if (h.startsWith('/berita/')) return detail(decodeURIComponent(h.slice(8)), my);
    if (h === '/berita') return berita(my);
    if (h === '/galeri') return galeri();
    page.innerHTML = (pages[h] || (() => `<div class="empty"><h2>Halaman tidak ditemukan</h2><a class="btn" href="#/">Ke Beranda</a></div>`))();
  }
  function chrome() {
    const p = B.profil, n = p.nama_puskesmas || CFG.NAMA, wa = waLink(B.kontak.whatsapp), b = $('#navWa');
    const lg = img(p.logo_url, 120), L = $('.logo');
    if (lg) { L.innerHTML = `<img src="${esc(lg)}" alt="" width="34" height="34" style="width:100%;height:100%;object-fit:contain;border-radius:8px;background:#fff">`; $('link[rel=icon]').href = lg; }
    $('#brandName').textContent = n; $('#footName').textContent = n; $('#footAddr').textContent = p.alamat || '';
    b.hidden = !wa; if (wa) b.href = wa;
  }

  // ---------- Mulai ----------
  $('#navLinks').innerHTML = NAV.map(([r, t]) => `<a href="#${r}" data-r="${r}">${t}</a>`).join('');
  $('#menuBtn').onclick = () => { const o = $('#navLinks').classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', o); };
  $('#yr').textContent = new Date().getFullYear();
  U.theme();
  addEventListener('hashchange', () => B && route());
  let first = true;
  api.swr('bootstrap', {}, d => {
    B = d; chrome();
    if (first) { first = false; route(); } else if (!cur.startsWith('/berita')) route(true);   // data baru dari server → segarkan tanpa lompat
  }, e => { page.innerHTML = `<div class="empty"><h2>Gagal memuat data</h2><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">Muat ulang</button></div>`; });
})();
