
const btnNotif = document.getElementById("btnNotif");
const panelNotif = document.getElementById("panelNotif");
const badgeNotif = document.getElementById("badgeNotif");

if (btnNotif && panelNotif && badgeNotif) {

  // Contoh data notifikasi
  let notifikasi = JSON.parse(
    localStorage.getItem("ls_notifikasi") || "null"
  );

  if (!Array.isArray(notifikasi)) {
    notifikasi = [
      {
        id: 1,
        judul: "Selamat datang di Lapak Sekota!",
        isi: "Yuk, temukan produk menarik dari tetangga sekitar.",
        waktu: "Baru saja",
        dibaca: false
      },
      {
        id: 2,
        judul: "Jelajahi produk lokal",
        isi: "Dukung UMKM dan penjual di sekitar kamu.",
        waktu: "Baru saja",
        dibaca: false
      }
    ];

    localStorage.setItem(
      "ls_notifikasi",
      JSON.stringify(notifikasi)
    );
  }

  // Tampilkan notifikasi
  function tampilNotif() {
    const belumDibaca = notifikasi.filter(n => !n.dibaca);

    badgeNotif.textContent = belumDibaca.length;
    badgeNotif.hidden = belumDibaca.length === 0;

    panelNotif.innerHTML = `
      <h3>Notifikasi</h3>
      ${
        notifikasi.length
        ? notifikasi.map(n => `
          <button class="item ${n.dibaca ? "" : "baru"}"
                  data-id="${n.id}">
            <strong>${n.judul}</strong>
            <small>${n.isi}</small>
            <small>${n.waktu}</small>
          </button>
        `).join("")
        : "<p class='m' style='padding:12px'>Belum ada notifikasi.</p>"
      }
    `;
  }

  tampilNotif();

  // Buka dan tutup panel
  btnNotif.addEventListener("click", () => {
    const buka = panelNotif.hidden;

    panelNotif.hidden = !buka;
    btnNotif.setAttribute("aria-expanded", String(buka));
  });

  // Tandai notifikasi sudah dibaca
  panelNotif.addEventListener("click", e => {
    const item = e.target.closest(".item");

    if (!item) return;

    const id = Number(item.dataset.id);
    const notif = notifikasi.find(n => n.id === id);

    if (notif) {
      notif.dibaca = true;

      localStorage.setItem(
        "ls_notifikasi",
        JSON.stringify(notifikasi)
      );

      tampilNotif();
    }
  });

  // Klik di luar panel untuk menutup
  document.addEventListener("click", e => {
    if (
      !panelNotif.contains(e.target) &&
      !btnNotif.contains(e.target)
    ) {
      panelNotif.hidden = true;
      btnNotif.setAttribute("aria-expanded", "false");
    }
  });
}
