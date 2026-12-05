(() => {
  const gid = i => document.getElementById(i);
  const err = m => { const e = gid("ckErr"); if (e) { e.hidden = false; e.textContent = "Ada error: " + m; } };
  window.addEventListener("error", ev => err(ev.message + " (checkout.js baris " + ev.lineno + ")"));
  try { jalan(); } catch (x) { err(x.message); }

  function jalan() {
    const $ = gid;
    const NILAI = 100; // 1 poin = Rp100
    const KIRIM = [
      { nama: "Kurir lokal",   ket: "Estimasi minimal 3 hari",       est: "Minimal 3 hari",                ongkir: 5000 },
      { nama: "Kurir ekspres", ket: "Estimasi sekitar 2–3 jam",      est: "Sekitar 2–3 jam",               ongkir: 12000 },
      { nama: "Ambil di toko", ket: "Gratis, ambil sendiri di toko", est: "Siap diambil sekitar 45 menit", ongkir: 0 }
    ];
    const COD = "Bayar di tempat (COD)";
    const BANK = [["BCA", "39358"], ["Mandiri", "88608"], ["BNI", "8808"], ["BRI", "26215"]];
    const IKON = {
      toko: '<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8h14v-8"/>',
      bank: '<rect x="3" y="10" width="18" height="10"/><path d="M12 3 2 9h20z"/><path d="M6 13v4M10 13v4M14 13v4M18 13v4"/>',
      jam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      uang: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>'
    };

    const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const rp = n => "Rp" + Math.round(n).toLocaleString("id-ID");
    const angka = s => parseInt(String(s).replace(/\D/g, "")) || 0;
    const tgl = d => d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    const tglJam = d => tgl(d) + ", " + String(d.getHours()).padStart(2, "0") + "." + String(d.getMinutes()).padStart(2, "0");
    const svg = p => `<svg viewBox="0 0 24 24">${p}</svg>`;

    /* ---------- keranjang, dikelompokkan per toko ---------- */
    let cart = [], tokoList = [], sub = 0, jumlahItem = 0;
    function susun() {
      cart = KRJ.get().map(i => {
        const p = PRODUK.find(x => x.nama === i.nama) || {};
        return { nama: i.nama, qty: Number(i.qty) || 1, harga: angka(i.harga || p.harga), foto: i.foto || p.foto || "", toko: i.penjual || p.penjual || "Toko lokal" };
      }).filter(i => i.nama && i.harga > 0);
      tokoList = [];
      cart.forEach(i => {
        let t = tokoList.find(x => x.nama === i.toko);
        if (!t) { t = { nama: i.toko, items: [], sub: 0 }; tokoList.push(t); }
        t.items.push(i); t.sub += i.harga * i.qty;
      });
      sub = cart.reduce((a, i) => a + i.harga * i.qty, 0);
      jumlahItem = cart.reduce((a, i) => a + i.qty, 0);
    }
    susun();

    function ubahQty(nama, d) {
      const l = KRJ.get(), i = l.findIndex(x => x.nama === nama);
      if (i < 0) return;
      l[i].qty = (Number(l[i].qty) || 1) + d;
      if (l[i].qty <= 0) l.splice(i, 1);
      KRJ.set(l); susun(); tampil();
    }

    /* ---------- state ---------- */
    const u = user() || { nama: "", email: "" }, kunciA = "alamat_" + u.email;
    let kirim = S.get("co_kirim", "Kurir lokal");
    if (!KIRIM.some(x => x.nama === kirim)) kirim = "Kurir lokal";
    let bayar = S.get("co_bayar", "QRIS");
    if (!["QRIS", "Transfer bank", "PayLater", COD].includes(bayar)) bayar = "QRIS";
    let bank = S.get("co_bank", "BCA");
    if (!BANK.some(b => b[0] === bank)) bank = "BCA";
    let tenor = S.get("co_tenor", 1), pakaiPoin = false, timer = null, aksiOk = null;

    const K = () => KIRIM.find(x => x.nama === kirim);
    const bolehCOD = () => kirim !== "Ambil di toko";
    const saldo = () => S.get("poin", 120);
    const limitPL = () => S.get("paylater_limit", 1500000);
    const sisaPL = () => Math.max(0, limitPL() - S.get("paylater_dipakai", 0));
    const jatuhTempo = () => { const d = new Date(); d.setMonth(d.getMonth() + 1); return d; };
    const catatan = () => S.get("co_catatan", {});

    const hit = () => {
      const ong = K().ongkir;
      const bisa = Math.min(saldo(), Math.floor(sub / NILAI)); // tidak melebihi saldo & subtotal
      const pakai = pakaiPoin ? bisa : 0, pot = pakai * NILAI, total = sub + ong - pot;
      return { ong, bisa, pakai, pot, total, dapat: Math.floor(total / 1000) };
    };

    /* ---------- alamat ---------- */
    const alamat = () => S.get(kunciA, { nama: u.nama, telp: "08xx xxxx xxxx", alamat: "Jl. Contoh No. 12, kelurahan, kecamatan, kota" });
    const alamatLengkap = a => a.nama && !/xx/i.test(a.telp) && !/^Jl\. Contoh/.test(a.alamat);
    const tampilAlamat = () => {
      const a = alamat();
      $("alamatLihat").innerHTML = `<b>${esc(a.nama)} · ${esc(a.telp)}</b><small>${esc(a.alamat)}</small>`;
    };
    const formAlamat = buka => {
      $("alamatForm").hidden = !buka; $("ubahAlamat").hidden = buka;
      if (buka) { const a = alamat(); $("aNama").value = a.nama; $("aTelp").value = a.telp; $("aAlamat").value = a.alamat; }
    };
    $("ubahAlamat").onclick = () => formAlamat(true);
    $("batalA").onclick = () => formAlamat(false);
    $("simpanA").onclick = () => {
      const nama = $("aNama").value.trim(), telp = $("aTelp").value.trim(), almt = $("aAlamat").value.trim();
      if (!nama || !telp || !almt) return toast("Lengkapi nama, nomor HP, dan alamat");
      S.set(kunciA, { nama, telp, alamat: almt });
      tampilAlamat(); formAlamat(false); toast("Alamat disimpan");
    };

    /* ---------- detail di bawah metode terpilih ---------- */
    function detail(k) {
      const h = hit();
      if (k === "QRIS") return "Kode QR muncul setelah kamu menekan Bayar sekarang. Berlaku 15 menit.";
      if (k === "Transfer bank") return `Pilih bank
        <div class="ck-chips" style="margin-top:6px">${BANK.map(b => `<span class="chip${b[0] === bank ? " on" : ""}" data-bank="${b[0]}">${b[0]}</span>`).join("")}</div>
        <small>Nomor Virtual Account muncul setelah Bayar sekarang.</small>`;
      if (k === "PayLater") {
        const cukup = h.total <= sisaPL();
        return `<div class="ck-kv"><small>Limit tersedia</small><b>${rp(sisaPL())}</b></div>
          <div class="ck-kv"><small>Nominal transaksi</small><b>${rp(h.total)}</b></div>
          <small>Pilih tenor</small>
          <div class="ck-chips">${[1, 3, 6].map(n => `<span class="chip${n === tenor ? " on" : ""}" data-tenor="${n}">${n === 1 ? "Bulan depan" : n + " bulan"}</span>`).join("")}</div>
          ${cukup
            ? `<div class="ck-kv" style="margin-top:8px"><small>Estimasi cicilan</small><b>${rp(Math.ceil(h.total / tenor))}${tenor > 1 ? " / bulan" : ""}</b></div>
               <div class="ck-kv"><small>Jatuh tempo pertama</small><b>${tgl(jatuhTempo())}</b></div>`
            : `<div class="ck-warn">Limit PayLater tidak cukup untuk transaksi ini. Pilih metode lain atau kurangi belanjaan.</div>`}
          <small>Limit dan tagihan masih simulasi.</small>`;
      }
      return `Bayar tunai ke kurir saat barang diterima. Total yang harus dibayar: <b>${rp(h.total)}</b>.`;
    }

    /* ---------- tampilan ---------- */
    function tampil() {
      if (!bolehCOD() && bayar === COD) { bayar = "QRIS"; toast("COD hanya untuk kurir, metode diganti ke QRIS"); }
      const h = hit();

      $("toko").innerHTML = tokoList.length ? tokoList.map((t, n) => `<section class="card ck-card">
        <div class="ck-toko-h"><span class="ck-ic">${svg(IKON.toko)}</span><div><b>${esc(t.nama)}</b><small>Toko ${n + 1}</small></div></div>
        ${t.items.map(i => `<div class="ck-item">
          <span class="foto"><img src="../assets/img/${esc(i.foto)}" alt="" onerror="this.remove()"></span>
          <div class="grow"><b>${esc(i.nama)}</b><div class="ck-harga">${rp(i.harga)}</div></div>
          <div class="ck-qty">
            <button type="button" data-qty="-1" data-nama="${esc(i.nama)}" aria-label="Kurangi">−</button>
            <span>${i.qty}</span>
            <button type="button" data-qty="1" data-nama="${esc(i.nama)}" aria-label="Tambah">+</button>
          </div></div>`).join("")}
        <input class="ck-note-in" data-cat="${esc(t.nama)}" placeholder="Tambah catatan untuk penjual" value="${esc(catatan()[t.nama] || "")}">
        <div class="row ck-subtoko"><small>Subtotal toko</small><b>${rp(t.sub)}</b></div></section>`).join("")
        : `<section class="card ck-card"><p class="m">Keranjang masih kosong atau datanya tidak terbaca. <a class="g b" href="../index.html">Belanja dulu</a></p></section>`;

      $("kirim").innerHTML = KIRIM.map(x => `<div class="ck-opt${x.nama === kirim ? " on" : ""}" data-kirim="${x.nama}">
        <div class="grow"><b>${x.nama}</b><small>${x.ket}</small></div>
        <span class="ck-price${x.ongkir ? "" : " free"}">${x.ongkir ? rp(x.ongkir) : "Gratis"}</span><i class="ck-radio"></i></div>`).join("");

      const BAYAR = [
        { k: "QRIS", ket: "Bayar lewat e-wallet atau m-banking", logo: "QRIS" },
        { k: "Transfer bank", ket: "Virtual account BCA, Mandiri, BNI, BRI", ic: IKON.bank },
        { k: "PayLater", ket: "Belanja s.d. " + rp(limitPL()) + ", cicil sampai 6 bulan", ic: IKON.jam },
        { k: COD, ket: "Bayar tunai saat barang diterima", ic: IKON.uang }
      ];
      $("bayar").innerHTML = BAYAR.map(x => {
        const off = x.k === COD && !bolehCOD(), on = x.k === bayar;
        return `<div class="ck-opt${on ? " on" : ""}${off ? " off" : ""}" data-bayar="${x.k}">
          ${x.logo ? `<span class="ck-logo">${x.logo}</span>` : `<span class="ck-ic">${svg(x.ic)}</span>`}
          <div class="grow"><b>${x.k}</b><small>${off ? "Tidak tersedia untuk ambil di toko" : x.ket}</small></div><i class="ck-radio"></i></div>
          ${on ? `<div class="ck-detail">${detail(x.k)}</div>` : ""}`;
      }).join("");

      $("poinSaldo").textContent = `Saldo ${saldo()} poin · setara ${rp(saldo() * NILAI)}`;
      $("pakaiPoin").disabled = h.bisa <= 0;
      $("pakaiPoin").checked = pakaiPoin && h.bisa > 0;
      $("poinBisa").textContent = `${h.bisa} poin (${rp(h.bisa * NILAI)})`;
      $("poinPakaiRow").hidden = !h.pakai;
      $("poinPakai").textContent = `${h.pakai} poin (-${rp(h.pot)})`;
      $("poinDapat").textContent = "+" + h.dapat + " poin";

      $("rSub").textContent = rp(sub);
      $("rOng").textContent = h.ong ? rp(h.ong) : "Gratis";
      $("rPotRow").hidden = !h.pakai;
      $("rPot").textContent = "-" + rp(h.pot);
      $("rTotal").textContent = rp(h.total);

      $("bItem").textContent = jumlahItem;
      $("bTotal").textContent = rp(h.total);
      $("bHemat").hidden = !h.pot;
      $("bHemat").textContent = "Hemat " + rp(h.pot);
      const btn = $("bayarBtn");
      btn.textContent = bayar === COD ? "Buat pesanan" : "Bayar sekarang";
      btn.disabled = !cart.length;

      S.set("co_kirim", kirim); S.set("co_bayar", bayar); S.set("co_bank", bank); S.set("co_tenor", tenor);
    }

    document.addEventListener("click", e => {
      let el;
      if ((el = e.target.closest("[data-qty]"))) ubahQty(el.dataset.nama, +el.dataset.qty);
      else if ((el = e.target.closest("[data-kirim]"))) { kirim = el.dataset.kirim; tampil(); }
      else if ((el = e.target.closest("[data-bayar]"))) {
        if (el.classList.contains("off")) return toast("COD hanya tersedia untuk Kurir Lokal atau Kurir Ekspres");
        bayar = el.dataset.bayar; tampil();
      }
      else if ((el = e.target.closest("[data-bank]"))) { bank = el.dataset.bank; tampil(); }
      else if ((el = e.target.closest("[data-tenor]"))) { tenor = +el.dataset.tenor; tampil(); }
      else if ((el = e.target.closest("[data-act]"))) {
        const a = el.dataset.act;
        if (a === "tutup") tutup();
        else if (a === "ok" && aksiOk) aksiOk();
        else if (a === "salin") salin(el.dataset.v);
      }
      else if (e.target === $("ov")) tutup();
    });
    document.addEventListener("input", e => {
      const el = e.target.closest("[data-cat]");
      if (!el) return;
      const c = catatan(); c[el.dataset.cat] = el.value; S.set("co_catatan", c);
    });
    $("pakaiPoin").onchange = e => { pakaiPoin = e.target.checked; tampil(); };
    document.addEventListener("keydown", e => { if (e.key === "Escape") tutup(); });

    /* ---------- panel instruksi pembayaran ---------- */
    const bukaSheet = html => { $("sheet").innerHTML = html; $("ov").classList.add("on"); };
    function tutup() { clearInterval(timer); aksiOk = null; $("ov").classList.remove("on"); }

    async function salin(teks) {
      try { await navigator.clipboard.writeText(teks); }
      catch { const a = document.createElement("textarea"); a.value = teks; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); }
      toast("Nomor pembayaran disalin");
    }

    // kode QR contoh (bukan QR sungguhan, tidak bisa dipindai)
    function qr(seed) {
      let s = seed >>> 0;
      const r = () => { s += 0x6D2B79F5; let x = s; x = Math.imul(x ^ x >>> 15, x | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296; };
      const n = 25, fin = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#27332F"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#27332F"/>`;
      let d = "";
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const finder = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
        if (!finder && r() > .5) d += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
      }
      return `<svg class="ck-qr" viewBox="0 0 25 25" shape-rendering="crispEdges"><g fill="#27332F">${d}</g>${fin(0, 0)}${fin(n - 7, 0)}${fin(0, n - 7)}</svg>`;
    }

    function bukaQris() {
      const h = hit(), batas = Date.now() + 15 * 60000;
      bukaSheet(`<div class="ck-sh-h"><h2>Bayar dengan QRIS</h2><span class="ck-pill">Simulasi</span></div>
        ${qr(h.total + Date.now())}
        <div class="ck-center"><small>Total pembayaran</small><div class="ck-amt">${rp(h.total)}</div>
          <small>Bayar sebelum <b id="cd">15:00</b></small></div>
        <p class="ck-note">Kode QR ini hanya contoh dan tidak bisa dipindai. Belum terhubung ke payment gateway, jadi tombol di bawah hanya mensimulasikan pembayaran berhasil.</p>
        <button type="button" class="btn" id="btnOk" data-act="ok">Saya sudah bayar (simulasi)</button>
        <button type="button" class="btn o" data-act="tutup">Kembali</button>`);
      aksiOk = () => selesai("Dibayar (simulasi)", "QRIS");
      clearInterval(timer);
      timer = setInterval(() => {
        const d = Math.max(0, Math.round((batas - Date.now()) / 1000));
        $("cd").textContent = String(Math.floor(d / 60)).padStart(2, "0") + ":" + String(d % 60).padStart(2, "0");
        if (!d) { clearInterval(timer); $("btnOk").disabled = true; $("cd").textContent = "waktu habis"; }
      }, 1000);
    }

    function bukaVA() {
      const h = hit(), b = BANK.find(x => x[0] === bank);
      const va = b[1] + String(Math.floor(Math.random() * 1e10)).padStart(10, "0");
      const batas = new Date(Date.now() + 24 * 36e5);
      bukaSheet(`<div class="ck-sh-h"><h2>Transfer ${b[0]}</h2><span class="ck-pill">Simulasi</span></div>
        <div class="ck-box">
          <small>Nomor Virtual Account</small>
          <div class="ck-va">${va}</div>
          <div class="ck-kv" style="margin-top:8px"><small>Bank</small><b>${b[0]}</b></div>
          <div class="ck-kv"><small>Nama penerima</small><b>Lapak Sekota (Simulasi)</b></div>
          <div class="ck-kv"><small>Nominal</small><b>${rp(h.total)}</b></div>
          <div class="ck-kv"><small>Bayar sebelum</small><b>${tglJam(batas)}</b></div>
        </div>
        <p class="ck-note">Nomor ini hanya contoh dan tidak akan menerima uang sungguhan. Belum terhubung ke payment gateway.</p>
        <button type="button" class="btn o" data-act="salin" data-v="${va}">Salin nomor pembayaran</button>
        <button type="button" class="btn" data-act="ok">Saya sudah transfer (simulasi)</button>
        <button type="button" class="btn o" data-act="tutup">Kembali</button>`);
      aksiOk = () => selesai("Dibayar (simulasi)", b[0] + " Virtual Account " + va);
    }

    function bukaPayLater() {
      const h = hit(), cicil = Math.ceil(h.total / tenor), jt = jatuhTempo();
      const tenorTxt = tenor === 1 ? "Bayar penuh bulan depan" : tenor + " bulan, 0%";
      bukaSheet(`<div class="ck-sh-h"><h2>Konfirmasi PayLater</h2><span class="ck-pill">Simulasi</span></div>
        <div class="ck-box">
          <div class="ck-kv"><small>Limit tersedia</small><b>${rp(sisaPL())}</b></div>
          <div class="ck-kv"><small>Nominal transaksi</small><b>${rp(h.total)}</b></div>
          <div class="ck-kv"><small>Tenor</small><b>${tenorTxt}</b></div>
          <div class="ck-kv"><small>${tenor === 1 ? "Tagihan" : "Cicilan per bulan"}</small><b>${rp(cicil)}</b></div>
          <div class="ck-kv"><small>Jatuh tempo pertama</small><b>${tgl(jt)}</b></div>
          <div class="ck-kv"><small>Sisa limit setelahnya</small><b>${rp(sisaPL() - h.total)}</b></div>
        </div>
        <p class="ck-note">Limit dan tagihan PayLater masih simulasi dan tersimpan di browser ini.</p>
        <button type="button" class="btn" data-act="ok">Konfirmasi PayLater</button>
        <button type="button" class="btn o" data-act="tutup">Kembali</button>`);
      aksiOk = () => {
        S.set("paylater_dipakai", S.get("paylater_dipakai", 0) + h.total);
        selesai("Ditagihkan lewat PayLater", tenorTxt + " · jatuh tempo " + tgl(jt));
      };
    }

    /* ---------- selesai: simpan pesanan lalu ke halaman Pesanan Dibuat ---------- */
    function selesai(status, info) {
      const h = hit(), k = K(), cat = catatan();
      S.set("pesanan_pilihan", {
        // field lama (dibaca 10-pesanan-dibuat.html)
        kirim: k.nama, bayar, ongkir: k.ongkir, poinDipakai: h.pakai, potongan: h.pot, total: h.total, alamat: alamat(),
        // field baru
        subtotal: sub, estimasi: k.est, statusBayar: status, bayarSimulasi: true, bayarDetail: info || "", poinDidapat: h.dapat,
        pengambilan: k.nama === "Ambil di toko" ? "Ambil di " + tokoList.map(t => t.nama).join(", ") + ", tunjukkan nomor pesanan ke penjual" : "",
        toko: tokoList.map(t => ({ nama: t.nama, subtotal: t.sub, catatan: cat[t.nama] || "", items: t.items.map(i => ({ nama: i.nama, foto: i.foto, qty: i.qty, harga: i.harga })) }))
      });
      S.set("poin", saldo() - h.pakai + h.dapat);
      KRJ.set([]);
      clearInterval(timer);
      location.href = "10-pesanan-dibuat.html";
    }

    /* ---------- tombol bayar ---------- */
    $("bayarBtn").onclick = () => {
      if (!cart.length) return toast("Keranjang masih kosong");
      if (!alamatLengkap(alamat())) { formAlamat(true); window.scrollTo(0, 0); return toast("Lengkapi alamat pengiriman dulu"); }
      const h = hit();
      if (bayar === "QRIS") bukaQris();
      else if (bayar === "Transfer bank") bukaVA();
      else if (bayar === "PayLater") { if (h.total > sisaPL()) return toast("Limit PayLater tidak cukup"); bukaPayLater(); }
      else selesai("Belum dibayar (bayar di tempat)", "");
    };

    tampilAlamat(); tampil();
  }
})();