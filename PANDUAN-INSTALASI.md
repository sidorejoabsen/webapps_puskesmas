# 📋 Panduan Instalasi — Website UPTD Puskesmas Sidorejo

Arsitektur: **GitHub Pages** (situs publik + panel admin, statis) → `fetch()` → **Google Apps Script** (REST API, satu deployment) → Google Sheets + Drive.

```
puskesmas-sidorejo/     ← folder ini yang di-"git init" (index.html ada di sini)
├── index.html   admin.html   README.md
├── css/  style.css  admin.css
└── js/   config.js  util.js  app.js  admin.js
```
`Kode.gs` dan `appsscript.json` **tidak** diunggah ke GitHub.

---

## A. Backend (Google Apps Script)

1. Buka https://script.google.com → **Proyek baru**.
2. Ganti isi `Code.gs` dengan isi **Kode.gs**, lalu ubah nama file menjadi **Kode**.
3. (Disarankan) ⚙️ **Project Settings** → centang *Show "appsscript.json"* → ganti isinya dengan **appsscript.json**.
4. Dropdown fungsi → pilih `setupAppEnvironment` → ▶ **Run** → **Review permissions** → izinkan Drive & Sheets.
5. Buka **Execution log**: catat link Spreadsheet, link folder Drive, dan baris `🔑 … sandi awal`.
6. Buka Spreadsheet → sheet **Admin_Users** → ganti `ganti-dengan-email-anda@gmail.com` dengan email admin. Kolom `password_awal` boleh diisi sandi sendiri (minimal 8 karakter) untuk setiap admin. Setelah login pertama, sandi otomatis di-hash dan teks aslinya dihapus.
7. **Deploy → New deployment → ⚙️ Web app**
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
   - **Deploy**, lalu salin URL yang berakhiran **`/exec`**.

⚠️ Setiap kali `Kode.gs` diubah: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**.

## B. Isi URL backend

Buka `js/config.js` dan ganti `PASTE_URL_EXEC_DI_SINI` dengan URL `/exec` dari langkah A7.

## C. Deploy ke GitHub Pages (terminal)

1. Install Git dari https://git-scm.com/download/win, lalu buka PowerShell atau Command Prompt di folder proyek.
2. Identitas (sekali saja):
   ```
   git config --global user.name "Nama Anda"
   git config --global user.email "email-github-anda@contoh.com"
   ```
3. Di github.com: **+ → New repository** → nama `puskesmas-sidorejo` → **Public** → jangan centang apa pun → **Create**.
4. Di folder proyek, pastikan `dir` menampilkan `index.html`, `admin.html`, `css`, `js`. Lalu:
   ```
   git init
   git add .
   git commit -m "Website UPTD Puskesmas Sidorejo"
   git branch -M main
   git remote add origin https://github.com/USERNAME/puskesmas-sidorejo.git
   git push -u origin main
   ```
   Saat diminta *Password*, tempel **Personal Access Token** (https://github.com/settings/tokens → *Generate new token (classic)* → centang **repo**). Layar tampak kosong saat menempel, itu normal.
5. Repo → **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**. Situs aktif di `https://USERNAME.github.io/puskesmas-sidorejo/` dalam 1–2 menit.
6. Update berikutnya: `git add .` → `git commit -m "update"` → `git push`. Jika tampilan lama masih muncul, tekan **Ctrl+Shift+R**.

## D. Mengisi konten

1. Buka `.../puskesmas-sidorejo/admin.html`, masuk dengan email dan sandi.
2. Isi **Profil & Kontak** lebih dulu: nama puskesmas, alamat, jam, telepon, WhatsApp, peta, logo, dan banner. Lalu **Tenaga Kesehatan**, **Jadwal**, **Berita**, **Pengumuman**, dan **Galeri**.
3. Dashboard menampilkan daftar “Yang perlu dilengkapi”.
4. Ganti sandi di menu **Akun**.

**Lupa sandi?** Di sheet `Admin_Users`, kosongkan `password_hash` dan `salt` pada baris itu, lalu isi `password_awal` dengan sandi baru (minimal 8 karakter).

## E. Uji

| Skenario | Hasil yang diharapkan |
|---|---|
| Buka beranda | Muncul cepat; kunjungan berikutnya tampil instan dari cache |
| Cari berita, kata ada / tidak ada | Hasil muncul / “Berita tidak ditemukan” |
| Login email terdaftar / tidak terdaftar | Masuk ke dashboard / “Email atau kata sandi salah” |
| 5× salah sandi | Terkunci 15 menit |
| Foto > 5 MB | Dikompres otomatis lalu diunggah |
| Ubah konten di admin | Tampil di situs dalam beberapa detik |
| Layar HP 375 px | Menu hamburger, jadwal tampil sebagai kartu |

## Troubleshooting

| Gejala | Solusi |
|---|---|
| Situs 404 | `index.html` belum di root repo. Push ulang dari folder proyek. |
| Tampilan polos / CSS tidak muncul | Folder `css/` dan `js/` tidak ikut ter-push. Jangan upload lewat tombol “Upload files” di web GitHub. |
| “GAS_URL belum diisi” | Isi `js/config.js`, lalu commit dan push ulang. |
| “Tidak dapat terhubung ke server” | Deployment bukan *Anyone*, atau URL bukan yang berakhiran `/exec`. |
| Perubahan backend tidak berlaku | Buat **New version** pada deployment. |
| “Folder Drive belum disiapkan” | Jalankan `setupAppEnvironment`. |
| Setelah login layar tetap di halaman masuk | Pastikan sudah mengambil versi terbaru (Ctrl+Shift+R). |
| Sesi habis | Normal: sesi berlaku 6 jam. Masuk lagi. |
