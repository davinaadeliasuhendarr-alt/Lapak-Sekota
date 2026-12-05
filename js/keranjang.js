(function () {
  const KEY = 'keranjang';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const save = (l) => localStorage.setItem(KEY, JSON.stringify(l));

  // badge angka di ikon keranjang
  function updateBadge() {
    const cart = document.querySelector('.cart');
    if (!cart) return;
    let b = cart.querySelector('.badge');
    if (!b) {
      b = document.createElement('span');
      b.className = 'badge';
      cart.appendChild(b);
    }
    const n = load().reduce((a, i) => a + i.qty, 0);
    b.textContent = n;
    b.hidden = n === 0;
  }

  function toast(teks) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = teks;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 1500);
  }

  // kasih class ke harga & tombol tambah (kartu dibuat oleh app.js, jadi dipantau terus)
  function tandai() {
    document.querySelectorAll('.card').forEach((card) => {
      const btn = [...card.querySelectorAll('button, a')].find((el) => /tambah/i.test(el.textContent));
      if (!btn) return;
      btn.classList.add('btn-tambah');
      card.querySelectorAll('*').forEach((el) => {
        if (el.children.length === 0 && /^Rp\s?[\d.]+$/.test(el.textContent.trim())) {
          el.classList.add('harga');
        }
      });
    });
  }

  // klik tombol tambah
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-tambah');
    if (!btn) return;
    e.preventDefault();

    const card = btn.closest('.card');
    const nama = card.querySelector('.b').textContent.trim();
    const hargaEl = card.querySelector('.harga');
    const harga = hargaEl ? hargaEl.textContent.trim() : '';

    const list = load();
    const ada = list.find((i) => i.nama === nama);
    if (ada) ada.qty++;
    else list.push({ nama, harga, qty: 1 });
    save(list);

    updateBadge();
    toast(nama + ' ditambahkan ✓');
  });

  new MutationObserver(tandai).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => { tandai(); updateBadge(); });
})();