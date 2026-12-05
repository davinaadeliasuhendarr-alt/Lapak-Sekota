const $ = id => document.getElementById(id);

// Data dipisah per akun: key biasa jadi "ls_<akun>_<key>".
// Key di GLOBAL dipakai bersama semua akun (sesi login, tema, foto profil).
// Kalau login.html / daftar.html menyimpan daftar akun lewat S, tambahkan nama key-nya di sini.
const GLOBAL = ["user", "tema"];
const akunId = () => {
  try {
    const u = JSON.parse(localStorage.getItem("ls_user"));
    return u ? String(u.email || u.nama || "tamu").trim().toLowerCase() : "tamu";
  } catch { return "tamu"; }
};
const kunci = k => (GLOBAL.includes(k) || k.startsWith("foto_")) ? "ls_" + k : "ls_" + akunId() + "_" + k;

const S = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(kunci(k))) ?? d } catch { return d } },
  set(k, v) { localStorage.setItem(kunci(k), JSON.stringify(v)) }
};
const user = () => S.get("user", null);
// Dipanggil saat tombol Keluar ditekan
const keluar = () => { localStorage.removeItem("ls_user"); location.href = (location.pathname.includes("/pages/") ? "" : "pages/") + "login.html"; };
function toast(t) {
  const e = document.createElement("div"); e.className = "toast"; e.textContent = t;
  document.body.appendChild(e); setTimeout(() => e.remove(), 2200);
}

// Wajib login
const akar = location.pathname.includes("/pages/") ? "../" : "";
const hal = location.pathname.split("/").pop();
if (!user() && hal !== "login.html" && hal !== "daftar.html") location.replace(akar + "pages/login.html");

// Navigasi bawah
const tabs = [
  ["beranda", "Belanja", "index.html"],
  ["sekitar", "Sekitar", "pages/02-sekitar-saya.html"],
  ["patungan", "Patungan", "pages/04-patungan-belanja.html"],
  ["poin", "Poin", "pages/06-poin-belanja.html"],
  ["pesanan", "Pesanan", "pages/12-pesanan.html"],
  ["rapor", "Rapor", "pages/03-rapor-usaha.html"]
];

const t = document.getElementById("tabbar");
if (t) {
  const root = location.pathname.includes("/pages/") ? "../" : "";
  t.innerHTML = tabs.map(([k,n,f]) =>
    `<a href="${root}${f}"${t.dataset.on == k ? ' class="on"' : ''}>${n}</a>`
  ).join("");
}

// Keranjang (sekarang per akun lewat S)
const KRJ = {
  get() { const l = S.get("keranjang", []); return Array.isArray(l) ? l : [] },
  set(l) { S.set("keranjang", l) }
};

function tambahKeranjang(p) {
  const l = KRJ.get();
  const ada = l.find(x => x.nama === p.nama);
  if (ada) ada.qty = Number(ada.qty || 1) + 1;
  else l.push({ nama: p.nama, harga: p.harga, qty: 1, foto: p.foto, penjual: p.penjual });
  KRJ.set(l);
  toast(p.nama + " masuk keranjang");
}

// Produk dan kategori
const grid = document.getElementById("grid");
if (grid) {
  const inPages = location.pathname.includes("/pages/");
  const root = inPages ? "../" : "", pg = inPages ? "" : "pages/";
  const k = new URLSearchParams(location.search).get("k");
  const warna = ["", "c2", "c3", "c4"];

  const kartu = (p,j) => `<div class="card"><span class="foto l ${warna[j%4]}"><img src="${root}assets/img/${p.foto}" alt="${p.nama}" onerror="this.remove()"></span><small>${p.penjual}</small><div class="b">${p.nama}</div><div class="b">${p.harga}</div><button type="button" class="btn y" data-i="${PRODUK.indexOf(p)}">Tambah</button></div>`;

  const tampil = q => {
    const d = PRODUK.filter(p => (!k || p.kategori == k) && p.nama.toLowerCase().includes((q || "").toLowerCase()));
    grid.innerHTML = d.length ? d.map(kartu).join("") : "<small>Produk tidak ditemukan.</small>";
  };

  grid.addEventListener("click", e => {
    const b = e.target.closest("button[data-i]");
    if (b) tambahKeranjang(PRODUK[+b.dataset.i]);
  });

  document.getElementById("chips").innerHTML =
    `<a class="chip${k ? "" : " on"}" href="${root}index.html">Semua</a>` +
    KATEGORI.map(n => `<a class="chip${k == n ? " on" : ""}" href="${pg}kategori.html?k=${n}">${n}</a>`).join("");

  document.getElementById("cari").oninput = e => tampil(e.target.value);
  tampil();
}

// Salam dan foto
if (user()) {
  const nama = user().nama.trim().split(" ")[0].replace(/^./, c => c.toUpperCase());
  if ($("halo")) $("halo").textContent = "Halo, " + nama + "!";
  if ($("tbAvatar")) {
    const f = S.get("foto_" + user().email, null);
    if (f) { $("tbAvatar").style.backgroundImage = `url(${f})`; $("tbAvatar").textContent = ""; }
    else $("tbAvatar").textContent = nama.charAt(0);
  }
}

// Tema dan notifikasi
(() => {
  if (!$("btnNotif")) return;

  const BULAN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  const MATAHARI = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

  const setTema = t => {
    document.documentElement.dataset.tema = t;
    localStorage.setItem("ls_tema", t);
    $("btnTema").innerHTML = t === "gelap" ? MATAHARI : BULAN;
  };

  setTema(document.documentElement.dataset.tema || "terang");
  $("btnTema").onclick = () => setTema(document.documentElement.dataset.tema === "gelap" ? "terang" : "gelap");

  let notif = S.get("notif", [
    { id: 1, t: "Pesanan dibuat", d: "Kopi gayo dari Bu Sari sedang disiapkan.", baru: true },
    { id: 2, t: "Patungan hampir penuh", d: "Tinggal 1 orang lagi untuk harga khusus.", baru: true },
    { id: 3, t: "Poin bertambah", d: "Kamu dapat +24 poin dari belanja lokal.", baru: true }
  ]);

  const renderNotif = () => {
    const n = notif.filter(x => x.baru).length;
    $("badgeNotif").textContent = n;
    $("badgeNotif").hidden = n === 0;
    $("panelNotif").innerHTML = "<h3>Notifikasi</h3>" + notif.map(x =>
      `<button class="item ${x.baru ? "baru" : ""}" type="button" data-id="${x.id}"><b>${x.t}</b><small>${x.d}</small></button>`
    ).join("");
  };

  renderNotif();

  $("btnNotif").onclick = e => {
    e.stopPropagation();
    $("panelNotif").hidden = !$("panelNotif").hidden;
  };

  $("panelNotif").onclick = e => {
    const it = e.target.closest(".item");
    if (!it) return;
    const n = notif.find(x => x.id == it.dataset.id);
    if (n) n.baru = false;
    S.set("notif", notif);
    renderNotif();
  };

  document.addEventListener("click", e => {
    if (!e.target.closest(".topbar")) $("panelNotif").hidden = true;
  });
})();
