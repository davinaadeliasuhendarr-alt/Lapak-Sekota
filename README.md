# Lapak Sekota
Buka folder ini di VSCode, lalu jalankan ekstensi Live Server pada `index.html`.

- `css/style.css` : warna (di `:root`), kartu, tombol, dll. Ubah sekali, semua halaman ikut.
- `js/app.js` : tab bawah (dipakai semua halaman).
- `pages/` : satu file per layar (01 sampai 10).
- `assets/img/` : taruh foto produk di sini.

## Ganti gambar
Tiap produk punya `<img src="../assets/img/kopi-gayo.jpg">`. Simpan foto dengan nama itu di
`assets/img/` (atau ubah `src`-nya). Kalau file belum ada, kotak warna tampil otomatis.
Foto otomatis di-crop rapi lewat `object-fit: cover`.
