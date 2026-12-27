
import './style.css';

const app = document.querySelector('#app');

let mode = 'image';
let currentUser = null;
let generated = [];

const icon = `<span class="brand-mark">LS</span>`;

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function render() {
  app.innerHTML = `
    <header class="topbar">
      <div class="brand">
        ${icon}
        <div>
          <b>LS AI STUDIO</b>
          <small>CREATE YOUR AI WORLD</small>
        </div>
      </div>
      <button class="ghost" id="authBtn">
        ${currentUser ? 'Keluar' : 'Masuk'}
      </button>
    </header>

    <main>
      <section class="hero">
        <p class="eyebrow">YOUR CREATIVE AI WORKSPACE</p>
        <h1>Wujudkan imajinasimu<span>.</span></h1>
        <p class="muted">
          Buat gambar dan video dengan bantuan AI dalam satu studio.
        </p>
      </section>

      <section class="workspace">
        <div class="tabs">
          <button class="${mode === 'image' ? 'active' : ''}" data-mode="image">
            ✦ AI IMAGE
          </button>
          <button class="${mode === 'video' ? 'active' : ''}" data-mode="video">
            ▶ AI VIDEO
          </button>
        </div>

        <label for="prompt">DESKRIPSI KARYA</label>

        <textarea id="prompt"
          placeholder="${mode === 'image'
            ? 'Contoh: studio musik futuristik, pencahayaan emas sinematik...'
            : 'Contoh: kamera bergerak perlahan mengelilingi mobil sport...'}"
        ></textarea>

        <div class="controls">
          <div>
            <label for="model">MODEL / LAYANAN</label>
            <select id="model">
              <option value="puter">Puter.js - Mode tes gratis</option>
            </select>
          </div>

          <div>
            <label for="ratio">RASIO</label>
            <select id="ratio">
              <option>1:1</option>
              <option>16:9</option>
              <option>9:16</option>
              <option>4:5</option>
            </select>
          </div>
        </div>

        <button class="gold-btn" id="generate">
          GENERATE ${mode.toUpperCase()} <span>→</span>
        </button>

        <p class="notice" id="status">
          Puter.js mode tes gratis. Hasil berupa gambar contoh.
        </p>
      </section>

      <section class="result">
        <div class="section-head">
          <div>
            <p class="eyebrow">YOUR CREATIONS</p>
            <h2>Hasil karya</h2>
          </div>
          <span class="count">${generated.length} item</span>
        </div>

        <div id="gallery" class="gallery">
          ${
            generated.length
              ? generated.map(x => `
                <article class="tile">
                  ${
                    x.imageUrl
                      ? `<img src="${escapeHtml(x.imageUrl)}"
                          alt="${escapeHtml(x.prompt)}"
                          style="width:100%;height:auto;border-radius:12px;">`
                      : `<div class="tile-art">✦</div>`
                  }
                  <p>${escapeHtml(x.prompt)}</p>
                  <small>IMAGE · PUTER.JS TEST</small>
                </article>
              `).join('')
              : '<div class="empty">Hasil karyamu akan tampil di sini.</div>'
          }
        </div>
      </section>

      <footer>
        © ${new Date().getFullYear()} LS AI STUDIO · Built for creators
      </footer>
    </main>

    <div class="modal hidden" id="modal">
      <div class="modal-card">
        <button class="close" id="close">×</button>
        <p class="eyebrow">ACCOUNT</p>
        <h2>Masuk ke studio</h2>
        <p class="muted">
          Form ini masih menggunakan mode demo.
        </p>
        <input id="email" type="email" placeholder="Email"/>
        <input id="password" type="password" placeholder="Password"/>
        <button class="gold-btn" id="demoLogin">
          Lanjutkan mode demo
        </button>
      </div>
    </div>
  `;

  document.querySelectorAll('[data-mode]').forEach(button => {
    button.onclick = () => {
      mode = button.dataset.mode;
      render();
    };
  });

  document.querySelector('#generate').onclick = generate;

  document.querySelector('#authBtn').onclick = () => {
    if (currentUser) {
      currentUser = null;
      render();
    } else {
      document.querySelector('#modal').classList.remove('hidden');
    }
  };

  document.querySelector('#close').onclick = () => {
    document.querySelector('#modal').classList.add('hidden');
  };

  document.querySelector('#demoLogin').onclick = () => {
    const email = document.querySelector('#email').value.trim();

    if (!email) {
      alert('Masukkan email untuk mode demo.');
      return;
    }

    currentUser = email;
    render();
  };
}

 
async function generate() {
  const prompt = document.querySelector('#prompt').value.trim();
  const status = document.querySelector('#status');
  const btn = document.querySelector('#generate');

  if (!prompt) {
    status.textContent = 'Tulis deskripsi terlebih dahulu.';
    return;
  }

  if (mode === 'video') {
    status.textContent =
      'Generator video belum tersedia. Saat ini hanya AI Image.';
    return;
  }

  if (!window.puter || !window.puter.ai) {
    status.textContent =
      'Puter.js belum berhasil dimuat. Muat ulang halaman.';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'MEMBUAT GAMBAR...';
  status.textContent = 'AI sedang membuat gambar berdasarkan prompt...';

  try {
    // FALSE = GENERASI GAMBAR SUNGGUHAN, BUKAN MODE TEST
    const image = await window.puter.ai.txt2img(prompt, false);

    if (!image || !image.src) {
      throw new Error('Gambar tidak berhasil diterima dari Puter.js.');
    }

    generated.unshift({
      type: 'image',
      prompt: prompt,
      imageUrl: image.src
    });

    render();

    document.querySelector('#status').textContent =
      'Berhasil! Gambar AI telah dibuat berdasarkan prompt Anda.';

  } catch (error) {
    status.textContent =
      'Gagal membuat gambar: ' +
      (error.message || 'Terjadi kesalahan.');

  } finally {
    const newButton = document.querySelector('#generate');

    if (newButton) {
      newButton.disabled = false;
      newButton.innerHTML =
        `GENERATE ${mode.toUpperCase()} <span>→</span>`;
    }
  }
}

render();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .catch(() => {});
  });
}
