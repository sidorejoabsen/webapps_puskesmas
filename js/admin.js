// Panel Admin — vanilla JS, login email+sandi, sesi token (6 jam)
(() => {
  'use strict';
  const { $, esc, api, img, fmtTgl, toast, rich } = U;
  let TOKEN = null, USER = null, PEND = {}, DATA = {};
  try { TOKEN = localStorage.getItem('adm_t'); } catch (e) {}
  const mod = $('#mod');

  const call = async b => {
    try { return (await api.post({ ...b, token: TOKEN })); }
    catch (e) { if (e.message === 'SESI_HABIS') { bye('Sesi berakhir, silakan masuk lagi.'); throw new Error('Sesi berakhir.'); } throw e; }
  };

  // ---------- Definisi modul ----------
  const T = (k, l, o = {}) => ({ k, l, ...o });
  const MOD = {
    berita: { t: 'Berita & Artikel', i: '📰', name: 'judul', cols: [['judul', 'Judul'], ['kategori', 'Kategori'], ['tanggal', 'Tanggal', 'd'], ['status', 'Status', 'b']], def: { status: 'Tayang', tanggal: U.today() },
      f: [T('judul', 'Judul', { req: 1 }), T('kategori', 'Kategori', { dl: 1, ph: 'mis. Gizi, KIA, Promkes' }), T('tanggal', 'Tanggal', { t: 'date' }), T('status', 'Status', { t: 'select', o: ['Tayang', 'Draft'] }), T('thumbnail_url', 'Foto sampul', { t: 'image', max: 1400 }), T('isi', 'Isi berita', { t: 'rich', req: 1 })] },
    pengumuman: { t: 'Pengumuman', i: '📢', name: 'judul', cols: [['judul', 'Judul'], ['tanggal_mulai', 'Mulai', 'd'], ['tanggal_selesai', 'Berakhir', 'd'], ['status', 'Status', 'b']], def: { status: 'Aktif', tanggal_mulai: U.today() },
      f: [T('judul', 'Judul', { req: 1 }), T('isi', 'Isi pengumuman', { t: 'area', rows: 5, req: 1 }), T('tanggal_mulai', 'Tanggal mulai tayang', { t: 'date' }), T('tanggal_selesai', 'Tanggal berakhir', { t: 'date', h: 'Kosongkan bila tidak ada batas.' }), T('status', 'Status', { t: 'select', o: ['Aktif', 'Nonaktif'] })] },
    nakes: { t: 'Tenaga Kesehatan', i: '🩺', name: 'nama', cols: [['nama', 'Nama'], ['jabatan', 'Jabatan'], ['spesialisasi', 'Spesialisasi'], ['urutan', 'Urutan']], def: { urutan: 1 },
      f: [T('nama', 'Nama lengkap', { req: 1 }), T('jabatan', 'Jabatan', { req: 1, ph: 'mis. Dokter Umum' }), T('spesialisasi', 'Spesialisasi / bidang'), T('urutan', 'Urutan tampil', { t: 'number', h: 'Angka kecil tampil lebih dulu.' }), T('foto_url', 'Foto', { t: 'image', max: 600 })] },
    jadwal: { t: 'Jadwal Pelayanan', i: '📅', name: 'nama_poli', cols: [['nama_poli', 'Poli / Layanan'], ['hari', 'Hari'], ['jam_buka', 'Buka'], ['jam_tutup', 'Tutup']], def: {},
      f: [T('nama_poli', 'Nama poli / layanan', { req: 1 }), T('hari', 'Hari', { req: 1, ph: 'mis. Senin - Kamis' }), T('jam_buka', 'Jam buka', { t: 'time', req: 1 }), T('jam_tutup', 'Jam tutup', { t: 'time', req: 1 }), T('keterangan', 'Keterangan')] },
    galeri: { t: 'Galeri Kegiatan', i: '🖼️', name: 'judul', img: 'foto_url', cols: [['judul', 'Judul'], ['kategori', 'Kategori'], ['tanggal', 'Tanggal', 'd']], def: { tanggal: U.today() },
      f: [T('judul', 'Judul kegiatan', { req: 1 }), T('kategori', 'Kategori', { dl: 1, ph: 'mis. Posyandu, Penyuluhan' }), T('tanggal', 'Tanggal', { t: 'date' }), T('keterangan', 'Keterangan'), T('foto_url', 'Foto', { t: 'image', max: 1600, req: 1 })] }
  };
  const PROF = [T('nama_puskesmas', 'Nama puskesmas', { req: 1 }), T('tagline', 'Tagline beranda'), T('sejarah', 'Sejarah', { t: 'area', rows: 5 }), T('visi', 'Visi', { t: 'area', rows: 2 }), T('misi', 'Misi', { t: 'area', rows: 4, h: 'Satu poin per baris.' }), T('nilai', 'Nilai-nilai', { t: 'area', rows: 3, h: 'Satu nilai per baris.' }), T('alamat', 'Alamat', { t: 'area', rows: 2 }), T('telp', 'Telepon', { t: 'tel' }), T('jam_buka', 'Jam operasional', { ph: 'mis. Senin - Sabtu, 07.30 - 14.00 WIB' }), T('embed_maps', 'Peta Google Maps', { t: 'area', rows: 3, h: 'Google Maps → Bagikan → Sematkan peta → salin kode HTML, tempel di sini.' }), T('banner_url', 'Foto banner beranda', { t: 'image', max: 1600 }), T('logo_url', 'Logo puskesmas', { t: 'image', max: 400, h: 'Disarankan gambar persegi (PNG/JPG), tampil di menu atas dan footer.' })];
  const KONT = [T('telepon', 'Telepon', { t: 'tel' }), T('whatsapp', 'WhatsApp', { t: 'tel', ph: '08xxxxxxxxxx', h: 'Tombol WhatsApp hanya muncul bila diisi.' }), T('email', 'Email', { t: 'email' }), T('instagram', 'Instagram'), T('facebook', 'Facebook')];

  // ---------- Form generik ----------
  function fld(f, v, cats) {
    const id = 'f_' + f.k, val = v ?? '', rq = f.req ? ' required' : '';
    let c;
    if (f.t === 'select') c = `<select id="${id}">${f.o.map(o => `<option${o === val ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    else if (f.t === 'area') c = `<textarea id="${id}" rows="${f.rows || 4}"${rq}>${esc(val)}</textarea>`;
    else if (f.t === 'rich') c = `<div class="tb">${[['bold', 'B'], ['italic', 'I'], ['formatBlock:H2', 'Judul'], ['formatBlock:H3', 'Sub'], ['insertUnorderedList', '• Daftar'], ['insertOrderedList', '1. Daftar'], ['createLink', '🔗 Link'], ['removeFormat', 'Bersihkan']].map(([k, t]) => `<button type="button" data-c="${k}">${t}</button>`).join('')}</div><div id="${id}" class="rte" contenteditable="true" role="textbox" aria-multiline="true">${val ? rich(val) : ''}</div>`;
    else if (f.t === 'image') c = `<div class="imgf"><img id="${id}_p" ${val ? `src="${esc(img(val, 300))}"` : 'hidden'} alt=""><input type="file" id="${id}" accept="image/jpeg,image/png,image/webp"><small>JPG/PNG/WebP. Otomatis dikecilkan agar situs tetap ringan.</small></div>`;
    else c = `<input id="${id}" type="${f.t || 'text'}" value="${esc(val)}"${rq}${f.t === 'number' ? ' min="0"' : ''}${f.dl ? ` list="dl_${f.k}"` : ''}${f.ph ? ` placeholder="${esc(f.ph)}"` : ''}>${f.dl ? `<datalist id="dl_${f.k}">${(cats || []).map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}`;
    return `<div class="fg"><label for="${id}">${f.l}${f.req ? ' *' : ''}</label>${c}${f.h ? `<small>${f.h}</small>` : ''}</div>`;
  }
  const read = fs => {
    const o = {};
    fs.forEach(f => {
      const el = $('#f_' + f.k); if (!el) return;
      if (f.t === 'image') { if (PEND[f.k]) { o.fileB64 = PEND[f.k].b64; o.fileMime = PEND[f.k].mime; o['fb_' + f.k] = PEND[f.k].b64; o['fm_' + f.k] = PEND[f.k].mime; } }
      else o[f.k] = f.t === 'rich' ? el.innerHTML : el.value;
    });
    return o;
  };
  function compress(file, max) {
    return new Promise((res, rej) => {
      const im = new Image(), u = URL.createObjectURL(file);
      im.onload = () => {
        const r = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * r); c.height = Math.round(im.height * r);
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u); const d = c.toDataURL('image/jpeg', .82); res({ b64: d.split(',')[1], mime: 'image/jpeg', preview: d });
      };
      im.onerror = () => rej(new Error('File bukan gambar yang valid.')); im.src = u;
    });
  }
  // Pasang perilaku editor & unggah foto pada kontainer
  function wire(root, fs) {
    root.querySelectorAll('.tb').forEach(tb => {
      tb.addEventListener('mousedown', e => e.preventDefault());
      tb.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        const [c, a] = b.dataset.c.split(':');
        if (c === 'createLink') { const u = prompt('Alamat link (diawali https://)'); if (u) document.execCommand(c, false, u); }
        else document.execCommand(c, false, a ? '<' + a + '>' : null);
      });
    });
    root.querySelectorAll('.rte').forEach(r => r.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); }));
    fs.filter(f => f.t === 'image').forEach(f => {
      $('#f_' + f.k, root).addEventListener('change', async e => {
        const file = e.target.files[0]; if (!file) return;
        if (file.size > 15 * 1024 * 1024) { e.target.value = ''; return toast('File terlalu besar (maks 15 MB).', 1); }
        if (file.size > 5 * 1024 * 1024) toast('File besar (' + (file.size / 1048576).toFixed(1) + ' MB) — dikompres otomatis.');
        try { const r = await compress(file, f.max || 1200); PEND[f.k] = r; const p = $('#f_' + f.k + '_p'); p.src = r.preview; p.hidden = false; }
        catch (x) { e.target.value = ''; toast(x.message, 1); }
      });
    });
  }
  const busy = (b, on, t) => { b.disabled = on; if (t) b.textContent = on ? 'Menyimpan…' : t; };
  const val = (fs, d) => {
    for (const f of fs) {
      if (!f.req) continue;
      if (f.t === 'rich') { if (!String(d[f.k] || '').replace(/<[^>]*>|&nbsp;/g, '').trim()) return f.l + ' wajib diisi.'; }
      else if (f.t === 'image') { if (!d.fileB64 && !d._has) return f.l + ' wajib diunggah.'; }
      else if (!String(d[f.k] || '').trim()) return f.l + ' wajib diisi.';
    }
    return '';
  };

  // ---------- Modal ----------
  const ov = $('#ov'), mb = $('#mb');
  const openM = h => { mb.innerHTML = h; ov.hidden = false; document.body.style.overflow = 'hidden'; return mb; };
  const closeM = () => { ov.hidden = true; mb.innerHTML = ''; document.body.style.overflow = ''; PEND = {}; };
  addEventListener('keydown', e => { if (e.key === 'Escape' && !ov.hidden) closeM(); });

  // ---------- Daftar CRUD ----------
  async function list(key) {
    const m = MOD[key]; mod.innerHTML = '<div class="sk" style="min-height:240px"></div>';
    let rows; try { rows = (await call({ action: 'list', ent: key })).data; } catch (e) { return mod.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
    DATA[key] = rows;
    mod.innerHTML = `<div class="bar"><input id="q" type="search" placeholder="Cari…" aria-label="Cari"><button class="btn" id="add">＋ Tambah</button></div><div id="tb"></div>`;
    const draw = () => {
      const q = $('#q').value.toLowerCase(), r = rows.filter(x => !q || JSON.stringify(x).toLowerCase().includes(q));
      $('#tb').innerHTML = r.length ? `<table class="tbl"><thead><tr>${m.img ? '<th></th>' : ''}${m.cols.map(c => `<th>${c[1]}</th>`).join('')}<th>Aksi</th></tr></thead><tbody>${r.map(x => `<tr>${m.img ? `<td data-l="Foto"><img class="thumb" loading="lazy" src="${esc(img(x[m.img], 120))}" alt=""></td>` : ''}${m.cols.map(([k, l, t]) => `<td data-l="${l}">${t === 'b' ? `<span class="chip ${/draft|nonaktif/i.test(x[k]) ? 'warn' : ''}">${esc(x[k])}</span>` : t === 'd' ? esc(fmtTgl(x[k]) || '—') : esc(x[k] ?? '')}</td>`).join('')}<td data-l="Aksi"><div class="acts"><button class="btn btn-o btn-sm" data-e="${esc(x.id)}">Ubah</button><button class="btn btn-d btn-sm" data-d="${esc(x.id)}">Hapus</button></div></td></tr>`).join('')}</tbody></table>` : `<div class="empty">${rows.length ? 'Tidak ada hasil.' : 'Belum ada data. Klik “Tambah”.'}</div>`;
    };
    draw();
    $('#q').addEventListener('input', draw);
    $('#add').onclick = () => form(key, null);
    $('#tb').addEventListener('click', e => {
      const eb = e.target.closest('[data-e]'), db = e.target.closest('[data-d]');
      if (eb) form(key, rows.find(x => x.id === eb.dataset.e));
      if (db) del(key, rows.find(x => x.id === db.dataset.d));
    });
  }
  async function form(key, row) {
    const m = MOD[key]; PEND = {};
    if (row && key === 'berita') {   // daftar berita tidak memuat isi → ambil lengkap
      toast('Memuat…');
      try { row = (await call({ action: 'get', ent: key, id: row.id })).data; } catch (e) { return toast(e.message, 1); }
    }
    const v = row || m.def, cats = [...new Set((DATA[key] || []).map(x => x.kategori).filter(Boolean))];
    const box = openM(`<h2>${row ? 'Ubah' : 'Tambah'} ${m.t}</h2><form id="mf" novalidate>${m.f.map(f => fld(f, v[f.k], cats)).join('')}<div class="macts"><button type="button" class="btn btn-o" id="cx">Batal</button><button class="btn" id="sv">Simpan</button></div></form>`);
    wire(box, m.f); $('#cx').onclick = closeM;
    $('#mf').addEventListener('submit', async e => {
      e.preventDefault();
      const d = read(m.f); d._has = !!(row && row[m.f.find(f => f.t === 'image')?.k]);
      const er = val(m.f, d); if (er) return toast(er, 1);
      delete d._has; if (row) d.id = row.id;
      const b = $('#sv'); busy(b, 1, 'Simpan');
      try { const r = await call({ action: 'save', ent: key, data: d }); toast(r.message || 'Tersimpan.'); closeM(); list(key); }
      catch (x) { toast(x.message, 1); busy(b, 0, 'Simpan'); }
    });
  }
  function del(key, row) {
    const m = MOD[key];
    openM(`<h2>Hapus data?</h2><p>“${esc(row[m.name])}” akan dihapus permanen dan tidak bisa dikembalikan.</p><div class="macts"><button class="btn btn-o" id="cx">Batal</button><button class="btn btn-d" id="ok">Ya, hapus</button></div>`);
    $('#cx').onclick = closeM;
    $('#ok').onclick = async () => {
      const b = $('#ok'); b.disabled = true;
      try { const r = await call({ action: 'del', ent: key, id: row.id }); toast(r.message); closeM(); list(key); } catch (x) { toast(x.message, 1); b.disabled = false; }
    };
  }

  // ---------- Dashboard ----------
  async function dash() {
    mod.innerHTML = '<div class="sk" style="min-height:240px"></div>';
    let s; try { s = (await call({ action: 'stats' })).data; } catch (e) { return mod.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
    const k = (n, l) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`;
    mod.innerHTML = `<div class="kpi">${k(s.berita.tayang + ' / ' + s.berita.total, 'Berita tayang / total')}${k(s.pengumuman.aktif, 'Pengumuman aktif')}${k(s.nakes, 'Tenaga kesehatan')}${k(s.jadwal, 'Jadwal pelayanan')}${k(s.galeri, 'Foto galeri')}</div>
      <div class="card box"><h2 style="font-size:1.1rem">${s.todo.length ? 'Yang perlu dilengkapi' : '✅ Semua data utama sudah lengkap'}</h2>${s.todo.length ? `<ul class="todo">${s.todo.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="mut">Situs siap dikunjungi masyarakat.</p>'}</div>`;
  }

  // ---------- Profil & Kontak ----------
  async function setting() {
    mod.innerHTML = '<div class="sk" style="min-height:240px"></div>'; PEND = {};
    let r; try { r = (await call({ action: 'getSetting' })).data; } catch (e) { return mod.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
    const p = r.profil || {}, kn = {}; (r.kontak || []).forEach(x => kn[x.label] = x.nilai);
    mod.innerHTML = `<form id="pf" class="card sec2" novalidate><h2 style="font-size:1.1rem">Profil Puskesmas</h2>${PROF.map(f => fld(f, p[f.k])).join('')}<button class="btn" id="sp">Simpan profil</button></form>
      <form id="kf" class="card sec2" novalidate><h2 style="font-size:1.1rem">Kontak</h2>${KONT.map(f => fld(f, kn[f.k])).join('')}<button class="btn" id="sk2">Simpan kontak</button></form>`;
    wire(mod, PROF);
    $('#pf').addEventListener('submit', async e => {
      e.preventDefault(); const d = read(PROF); d._has = !!p.banner_url; const er = val(PROF, d); if (er) return toast(er, 1); delete d._has;
      const b = $('#sp'); busy(b, 1, 'Simpan profil');
      try { toast((await call({ action: 'saveProfil', data: d })).message); setting(); } catch (x) { toast(x.message, 1); busy(b, 0, 'Simpan profil'); }
    });
    $('#kf').addEventListener('submit', async e => {
      e.preventDefault(); const b = $('#sk2'); busy(b, 1, 'Simpan kontak');
      try { toast((await call({ action: 'saveKontak', items: KONT.map(f => ({ label: f.k, nilai: $('#f_' + f.k).value })) })).message); } catch (x) { toast(x.message, 1); }
      busy(b, 0, 'Simpan kontak');
    });
  }

  // ---------- Akun ----------
  function akun() {
    mod.innerHTML = `<form id="af" class="card sec2" style="max-width:460px"><h2 style="font-size:1.1rem">Ubah kata sandi</h2><p class="mut">Masuk sebagai <b>${esc(USER.email)}</b></p>
      <div class="fg"><label for="a1">Kata sandi lama</label><input id="a1" type="password" autocomplete="current-password" required></div>
      <div class="fg"><label for="a2">Kata sandi baru</label><input id="a2" type="password" autocomplete="new-password" minlength="8" required><small>Minimal 8 karakter.</small></div>
      <button class="btn" id="sa">Simpan</button></form>`;
    $('#af').addEventListener('submit', async e => {
      e.preventDefault(); const b = $('#sa'); busy(b, 1, 'Simpan');
      try { toast((await call({ action: 'changePass', lama: $('#a1').value, baru: $('#a2').value })).message); $('#af').reset(); } catch (x) { toast(x.message, 1); }
      busy(b, 0, 'Simpan');
    });
  }

  // ---------- Router & sesi ----------
  const VIEWS = { dashboard: ['Dashboard', '📊', dash], profil: ['Profil & Kontak', '⚙️', setting], akun: ['Akun', '🔑', akun] };
  const ORDER = ['dashboard', 'berita', 'pengumuman', 'nakes', 'jadwal', 'galeri', 'profil', 'akun'];
  function go() {
    const k = ORDER.includes(location.hash.slice(2)) ? location.hash.slice(2) : 'dashboard';
    document.querySelectorAll('#anav a').forEach(a => a.classList.toggle('on', a.dataset.k === k));
    $('#ttl').textContent = (VIEWS[k] || [MOD[k].t])[0];
    scrollTo(0, 0); closeM();
    VIEWS[k] ? VIEWS[k][2]() : list(k);
  }
  function show() {
    $('#login').hidden = true; $('#app').hidden = false; $('#who').textContent = USER.nama + ' · ' + USER.peran;
    $('#anav').innerHTML = ORDER.map(k => { const [t, i] = VIEWS[k] || [MOD[k].t, MOD[k].i]; return `<a href="#/${k}" data-k="${k}">${i} ${t}</a>`; }).join('');
    go();
  }
  function bye(msg) {
    TOKEN = null; try { localStorage.removeItem('adm_t'); } catch (e) {}
    $('#app').hidden = true; $('#login').hidden = false; $('#le').textContent = msg || ''; $('#pw').value = '';
  }
  addEventListener('hashchange', () => TOKEN && USER && go());
  U.theme();
  $('#out').onclick = async () => { try { await api.post({ action: 'logout', token: TOKEN }); } catch (e) {} bye(); };
  $('#lf').addEventListener('submit', async e => {
    e.preventDefault(); const b = $('#lf button'); b.disabled = true; b.textContent = 'Memeriksa…'; $('#le').textContent = '';
    try {
      const r = (await api.post({ action: 'login', email: $('#em').value, password: $('#pw').value })).data;
      TOKEN = r.token; USER = r; try { localStorage.setItem('adm_t', TOKEN); } catch (x) {} show();
    } catch (x) { $('#le').textContent = x.message; }
    b.disabled = false; b.textContent = 'Masuk';
  });
  (async () => {
    if (!TOKEN) return bye();
    try { USER = (await api.post({ action: 'me', token: TOKEN })).data; show(); } catch (e) { bye(e.message === 'SESI_HABIS' ? '' : e.message); }
  })();
})();
