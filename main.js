
import './style.css';

const app = document.querySelector('#app');

let mode = 'image';
let currentUser = null;
let generated = [];
let db = null;
let favoriteFilter = 'all';

const icon = '<span class="brand-mark">LS</span>';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

// DATABASE
function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('LS_AI_STUDIO_DB', 1);

    request.onupgradeneeded = event => {
      const database = event.target.result;

      if (!database.objectStoreNames.contains('images')) {
        database.createObjectStore('images', { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onerror = () => reject(request.error);
  });
}

function saveImage(item) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('images', 'readwrite');
    transaction.objectStore('images').put(item);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
}

function loadImages() {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('images', 'readonly');
    const request = transaction.objectStore('images').getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function removeImageFromDatabase(id) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('images', 'readwrite');
    transaction.objectStore('images').delete(id);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
}

function clearImageDatabase() {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('images', 'readwrite');
    transaction.objectStore('images').clear();
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
}

// FAVORIT
async function toggleFavorite(id) {
  const item = generated.find(image => image.id === id);
  if (!item) return;

  const oldValue = Boolean(item.favorite);
  item.favorite = !oldValue;

  try {
    await saveImage(item);
    render();

    document.querySelector('#status').textContent =
      item.favorite
        ? 'Gambar berhasil ditambahkan ke favorit.'
        : 'Gambar dihapus dari favorit.';
  } catch (error) {
    item.favorite = oldValue;
    alert('Gagal menyimpan favorit.');
  }
}

// TAMPILAN
function render() {
  const displayedImages = favoriteFilter === 'favorites'
    ? generated.filter(item => item.favorite)
    : generated;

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
          Buat gambar dengan bantuan kecerdasan buatan.
        </p>
      </section>

      <section class="workspace">
        <div class="tabs">
          <button class="${mode === 'image' ? 'active' : ''}"
            data-mode="image">✦ AI IMAGE</button>

          <button class="${mode === 'video' ? 'active' : ''}"
            data-mode="video">▶ AI VIDEO</button>
        </div>

        <label for="prompt">DESKRIPSI KARYA</label>

        <textarea id="prompt"
          placeholder="Contoh: studio musik mewah, pencahayaan emas sinematik..."></textarea>

        <div class="controls">
          <div>
            <label for="model">MODEL / LAYANAN</label>
            <select id="model">
              <option value="puter">Puter.js AI Image</option>
            </select>
          </div>

          <div>
            <label for="ratio">RASIO GAMBAR</label>
            <select id="ratio">
              <option value="1:1">1:1 — Persegi</option>
              <option value="16:9">16:9 — YouTube</option>
              <option value="9:16">9:16 — TikTok / Shorts</option>
              <option value="4:5">4:5 — Instagram</option>
            </select>
          </div>
        </div>

        <button class="gold-btn" id="generate">
          GENERATE ${mode.toUpperCase()} <span>→</span>
        </button>

        <p class="notice" id="status">Siap membuat karya baru.</p>
      </section>

      <section class="result">
        <div class="section-head">
          <div>
            <p class="eyebrow">YOUR CREATIONS</p>
            <h2>Riwayat gambar</h2>
          </div>
          <span class="count">${generated.length} item</span>
        </div>

        <div class="tabs" style="margin-bottom:16px;">
          <button id="showAll"
            class="${favoriteFilter === 'all' ? 'active' : ''}">
            SEMUA GAMBAR
          </button>

          <button id="showFavorites"
            class="${favoriteFilter === 'favorites' ? 'active' : ''}">
            ⭐ FAVORIT (${generated.filter(item => item.favorite).length})
          </button>
        </div>

        ${
          generated.length
            ? `<button class="ghost" id="clearAll"
                style="margin-bottom:16px;">
                HAPUS SEMUA RIWAYAT
              </button>`
            : ''
        }

        <div id="gallery" class="gallery">
          ${
            displayedImages.length
              ? displayedImages.map(item => `
                <article class="tile">
                  <img
                    src="${escapeHtml(item.imageUrl)}"
                    alt="${escapeHtml(item.prompt)}"
                    style="width:100%;height:auto;border-radius:12px;"
                  />

                  <p>${escapeHtml(item.prompt)}</p>

                  <small>AI IMAGE · ${escapeHtml(item.ratio)}</small>

                  <button
                    class="gold-btn"
                    data-favorite="${item.id}"
                    style="margin-top:12px;">
                    ${item.favorite ? '⭐ HAPUS FAVORIT' : '☆ TAMBAHKAN FAVORIT'}
                  </button>

                  <button
                    class="gold-btn download-btn"
                    data-download="${generated.indexOf(item)}"
                    style="margin-top:8px;">
                    DOWNLOAD GAMBAR ↓
                  </button>

                  <button
                    class="ghost delete-btn"
                    data-delete="${item.id}"
                    style="margin-top:8px;">
                    HAPUS GAMBAR
                  </button>
                </article>
              `).join('')
              : `<div class="empty">${
                  favoriteFilter === 'favorites'
                    ? 'Belum ada gambar favorit.'
                    : 'Belum ada riwayat gambar.'
                }</div>`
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
        <p class="muted">Login demo sementara.</p>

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

  document.querySelectorAll('[data-download]').forEach(button => {
    button.onclick = () =>
      downloadImage(Number(button.dataset.download));
  });

  document.querySelectorAll('[data-delete]').forEach(button => {
    button.onclick = () =>
      deleteImage(Number(button.dataset.delete));
  });

  document.querySelectorAll('[data-favorite]').forEach(button => {
    button.onclick = () =>
      toggleFavorite(Number(button.dataset.favorite));
  });

  document.querySelector('#showAll').onclick = () => {
    favoriteFilter = 'all';
    render();
  };

  document.querySelector('#showFavorites').onclick = () => {
    favoriteFilter = 'favorites';
    render();
  };

  const clearButton = document.querySelector('#clearAll');
  if (clearButton) clearButton.onclick = clearAllImages;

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
      alert('Masukkan email terlebih dahulu.');
      return;
    }

    currentUser = email;
    render();
  };
}

// GENERATE IMAGE
async function generate() {
  const prompt = document.querySelector('#prompt').value.trim();
  const ratio = document.querySelector('#ratio').value;
  const status = document.querySelector('#status');
  const btn = document.querySelector('#generate');

  if (!prompt) {
    status.textContent = 'Tulis deskripsi terlebih dahulu.';
    return;
  }

  if (mode === 'video') {
    status.textContent = 'AI Video belum tersedia.';
    return;
  }

  if (!window.puter || !window.puter.ai) {
    status.textContent = 'Puter.js belum berhasil dimuat.';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'MEMBUAT GAMBAR...';
  status.textContent = 'AI sedang membuat gambar...';

  try {
    const image = await window.puter.ai.txt2img(prompt, {
      aspect_ratio: ratio
    });

    if (!image || !image.src) {
      throw new Error('Gambar tidak berhasil diterima.');
    }

    const item = {
      id: Date.now(),
      prompt,
      ratio,
      imageUrl: image.src,
      blob: null,
      favorite: false
    };

    try {
      const response = await fetch(image.src);
      if (response.ok) {
        item.blob = await response.blob();
      }
    } catch (error) {
      console.log('Blob tidak dapat disimpan:', error);
    }

    await saveImage(item);

    generated.unshift({
      ...item,
      imageUrl: item.blob
        ? URL.createObjectURL(item.blob)
        : item.imageUrl
    });

    favoriteFilter = 'all';
    render();

    document.querySelector('#status').textContent =
      'Gambar berhasil dibuat dan disimpan!';

  } catch (error) {
    status.textContent =
      'Gagal membuat gambar: ' +
      (error.message || 'Terjadi kesalahan.');

    btn.disabled = false;
    btn.innerHTML =
      `GENERATE ${mode.toUpperCase()} <span>→</span>`;
  }
}

// DOWNLOAD IMAGE
async function downloadImage(index) {
  const item = generated[index];
  if (!item) return;

  const button = document.querySelector(
    `[data-download="${index}"]`
  );

  try {
    button.disabled = true;
    button.textContent = 'MENYIAPKAN DOWNLOAD...';

    let blob = item.blob;

    if (!blob) {
      const response = await fetch(item.imageUrl);
      if (!response.ok) {
        throw new Error('Gambar tidak bisa diunduh.');
      }
      blob = await response.blob();
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `LS-AI-STUDIO-${Date.now()}.png`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    button.textContent = 'DOWNLOAD BERHASIL ✓';

  } catch (error) {
    window.open(item.imageUrl, '_blank');
    button.textContent = 'BUKA GAMBAR';
  } finally {
    button.disabled = false;
  }
}

// HAPUS SATU GAMBAR
async function deleteImage(id) {
  const item = generated.find(image => image.id === id);
  if (!item) return;

  if (!confirm('Yakin ingin menghapus gambar ini?')) return;

  try {
    await removeImageFromDatabase(id);

    if (item.blob && item.imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(item.imageUrl);
    }

    generated = generated.filter(image => image.id !== id);

    render();

    document.querySelector('#status').textContent =
      'Gambar berhasil dihapus dari riwayat.';

  } catch (error) {
    alert('Gagal menghapus gambar.');
  }
}

// HAPUS SEMUA RIWAYAT
async function clearAllImages() {
  if (!generated.length) return;

  if (!confirm('Yakin ingin menghapus SEMUA riwayat gambar?')) {
    return;
  }

  try {
    await clearImageDatabase();

    generated.forEach(item => {
      if (item.blob && item.imageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(item.imageUrl);
      }
    });

    generated = [];
    favoriteFilter = 'all';

    render();

    document.querySelector('#status').textContent =
      'Semua riwayat gambar berhasil dihapus.';

  } catch (error) {
    alert('Gagal menghapus semua riwayat.');
  }
}

// INITIALIZE
async function initialize() {
  render();

  try {
    await openDatabase();

    const savedImages = await loadImages();

    generated = savedImages
      .sort((a, b) => b.id - a.id)
      .map(item => ({
        ...item,
        favorite: Boolean(item.favorite),
        imageUrl: item.blob
          ? URL.createObjectURL(item.blob)
          : item.imageUrl
      }));

    render();

    document.querySelector('#status').textContent =
      'Riwayat gambar berhasil dimuat.';

  } catch (error) {
    console.error('Database error:', error);

    document.querySelector('#status').textContent =
      'Penyimpanan riwayat tidak tersedia.';
  }
}

initialize();

// SERVICE WORKER
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .catch(error => console.log(error));
  });
}
ue;
  const status = document.querySelector('#status');
  const btn = document.querySelector('#generate');

  if (!prompt) {
    status.textContent = 'Tulis deskripsi terlebih dahulu.';
    return;
  }

  if (mode === 'video') {
    status.textContent = 'AI Video belum tersedia.';
    return;
  }

  if (!window.puter || !window.puter.ai) {
    status.textContent = 'Puter.js belum berhasil dimuat.';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'MEMBUAT GAMBAR...';
  status.textContent = 'AI sedang membuat gambar...';

  try {
    const image = await window.puter.ai.txt2img(prompt, {
      aspect_ratio: ratio
    });

    if (!image || !image.src) {
      throw new Error('Gambar tidak berhasil diterima.');
    }

    const item = {
      id: Date.now(),
      prompt,
      ratio,
      imageUrl: image.src,
      blob: null,
      favorite: false
    };

    try {
      const response = await fetch(image.src);

      if (response.ok) {
        item.blob = await response.blob();
      }
    } catch (error) {
      console.log('Penyimpanan file lokal tidak tersedia:', error);
    }

    await saveImage(item);

    generated.unshift({
      ...item,
      imageUrl: item.blob
        ? URL.createObjectURL(item.blob)
        : item.imageUrl
    });

    favoriteFilter = 'all';
    render();

    document.querySelector('#status').textContent =
      'Gambar berhasil dibuat dan disimpan!';

  } catch (error) {
    status.textContent =
      'Gagal membuat gambar: ' +
      (error.message || 'Terjadi kesalahan.');

    btn.disabled = false;
    btn.innerHTML =
      `GENERATE ${mode.toUpperCase()} <span>→</span>`;
  }
}

// DOWNLOAD IMAGE
async function downloadImage(index) {
  const item = generated[index];

  if (!item) return;

  const button = document.querySelector(
    `[data-download="${index}"]`
  );

  try {
    button.disabled = true;
    button.textContent = 'MENYIAPKAN DOWNLOAD...';

    const response = await fetch(item.imageUrl);

    if (!response.ok) {
      throw new Error('Gambar tidak bisa diunduh.');
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `LS-AI-STUDIO-${Date.now()}.png`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    button.textContent = 'DOWNLOAD BERHASIL ✓';

  } catch (error) {
    window.open(item.imageUrl, '_blank');
    button.textContent = 'BUKA GAMBAR';

  } finally {
    button.disabled = false;
  }
}

// HAPUS SATU GAMBAR
async function deleteImage(id) {
  const item = generated.find(image => image.id === id);

  if (!item) return;

  if (!confirm('Yakin ingin menghapus gambar ini?')) {
    return;
  }

  try {
    await removeImageFromDatabase(id);

    if (item.blob && item.imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(item.imageUrl);
    }

    generated = generated.filter(image => image.id !== id);

    render();

    document.querySelector('#status').textContent =
      'Gambar berhasil dihapus dari riwayat.';

  } catch (error) {
    alert('Gagal menghapus gambar.');
  }
}

// HAPUS SEMUA RIWAYAT
async function clearAllImages() {
  if (!generated.length) return;

  if (!confirm('Yakin ingin menghapus SEMUA riwayat gambar?')) {
    return;
  }

  try {
    await clearImageDatabase();

    generated.forEach(item => {
      if (item.blob && item.imageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(item.imageUrl);
      }
    });

    generated = [];
    favoriteFilter = 'all';

    render();

    document.querySelector('#status').textContent =
      'Semua riwayat gambar berhasil dihapus.';

  } catch (error) {
    alert('Gagal menghapus semua riwayat.');
  }
}

// INITIALIZE
async function initialize() {
  render();

  try {
    await openDatabase();

    const savedImages = await loadImages();

    generated = savedImages
      .sort((a, b) => b.id - a.id)
      .map(item => ({
        ...item,
        favorite: Boolean(item.favorite),
        imageUrl: item.blob
          ? URL.createObjectURL(item.blob)
          : item.imageUrl
      }));

    render();

    document.querySelector('#status').textContent =
      'Riwayat gambar berhasil dimuat.';

  } catch (error) {
    console.error('Database error:', error);

    document.querySelector('#status').textContent =
      'Penyimpanan riwayat tidak tersedia.';
  }
}

initialize();

// SERVICE WORKER
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .catch(error => console.log(error));
  });
}
led = true;
  btn.textContent = 'MEMBUAT GAMBAR...';
  status.textContent = 'AI sedang membuat gambar...';

  try {
    const image = await window.puter.ai.txt2img(prompt, {
      aspect_ratio: ratio
    });

    if (!image || !image.src) {
      throw new Error('Gambar tidak berhasil diterima.');
    }

    const item = {
      id: Date.now(),
      prompt,
      ratio,
      imageUrl: image.src,
      blob: null,
      favorite: false
    };

    try {
      const response = await fetch(image.src);
      if (response.ok) item.blob = await response.blob();
    } catch (error) {
      console.log('Penyimpanan file lokal tidak tersedia:', error);
    }

    await saveImage(item);

    generated.unshift({
      ...item,
      imageUrl: item.blob
        ? URL.createObjectURL(item.blob)
        : item.imageUrl
    });

    favoriteFilter = 'all';
    render();

    document.querySelector('#status').textContent =
      'Gambar berhasil dibuat dan disimpan!';

  } catch (error) {
    status.textContent =
      'Gagal membuat gambar: ' +
      (error.message || 'Terjadi kesalahan.');

    btn.disabled = false;
    btn.innerHTML = `GENERATE ${mode.toUpperCase()} <span>→</span>`;
  }
}

// DOWNLOAD IMAGE
async function downloadImage(index) {
  const item = generated[index];
  if (!item) return;

  const button = document.querySelector(
    `[data-download="${index}"]`
  );

  try {
    button.disabled = true;
    button.textContent = 'MENYIAPKAN DOWNLOAD...';

    const response = await fetch(item.imageUrl);
    if (!response.ok) throw new Error('Gambar tidak bisa diunduh.');

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `LS-AI-STUDIO-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
    button.textContent = 'DOWNLOAD BERHASIL ✓';

  } catch (error) {
    window.open(item.imageUrl, '_blank');
    button.textContent = 'BUKA GAMBAR';
  } finally {
    button.disabled = false;
  }
}

// HAPUS SATU GAMBAR
async function deleteImage(id) {
  const item = generated.find(image => image.id === id);
  if (!item) return;

  if (!confirm('Yakin ingin menghapus gambar ini?')) return;

  try {
    await removeImageFromDatabase(id);

    if (item.blob && item.imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(item.imageUrl);
    }

    generated = generated.filter(image => image.id !== id);
    render();

    document.querySelector('#status').textContent =
      'Gambar berhasil dihapus dari riwayat.';
  } catch (error) {
    alert('Gagal menghapus gambar.');
  }
}

// HAPUS SEMUA RIWAYAT
async function clearAllImages() {
  if (!generated.length) return;

  if (!confirm('Yakin ingin menghapus SEMUA riwayat gambar?')) return;

  try {
    await clearImageDatabase();

    generated.forEach(item => {
      if (item.blob && item.imageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(item.imageUrl);
      }
    });

    generated = [];
    favoriteFilter = 'all';
    render();

    document.querySelector('#status').textContent =
      'Semua riwayat gambar berhasil dihapus.';
  } catch (error) {
    alert('Gagal menghapus semua riwayat.');
  }
}

// INITIALIZE
async function initialize() {
  render();

  try {
    await openDatabase();
    const savedImages = await loadImages();

    generated = savedImages
      .sort((a, b) => b.id - a.id)
      .map(item => ({
        ...item,
        favorite: Boolean(item.favorite),
        imageUrl: item.blob
          ? URL.createObjectURL(item.blob)
          : item.imageUrl
      }));

    render();

    document.querySelector('#status').textContent =
      'Riwayat gambar berhasil dimuat.';
  } catch (error) {
    console.error('Database error:', error);

    document.querySelector('#status').textContent =
      'Penyimpanan riwayat tidak tersedia.';
  }
}

initialize();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .catch(error => console.log(error));
  });
}
ement('a');
    link.href = url;
    link.download = `LS-AI-STUDIO-${Date.now()}.png`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    button.textContent = 'DOWNLOAD BERHASIL ✓';

  } catch (error) {
    window.open(item.imageUrl, '_blank');
    button.textContent = 'BUKA GAMBAR';
  } finally {
    button.disabled = false;
  }
}

// HAPUS SATU GAMBAR
async function deleteImage(id) {
  const item = generated.find(image => image.id === id);

  if (!item) return;

  if (!confirm('Yakin ingin menghapus gambar ini?')) {
    return;
  }

  try {
    await removeImageFromDatabase(id);

    if (item.blob && item.imageUrl.startsWith('blob:')) {
      URL.revokeObjectURL(item.imageUrl);
    }

    generated = generated.filter(image => image.id !== id);

    render();
    document.querySelector('#status').textContent =
      'Gambar berhasil dihapus dari riwayat.';

  } catch (error) {
    alert('Gagal menghapus gambar.');
  }
}

// HAPUS SEMUA RIWAYAT
async function clearAllImages() {
  if (!generated.length) return;

  if (!confirm('Yakin ingin menghapus SEMUA riwayat gambar?')) {
    return;
  }

  try {
    await clearImageDatabase();

    generated.forEach(item => {
      if (item.blob && item.imageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(item.imageUrl);
      }
    });

    generated = [];

    render();

    document.querySelector('#status').textContent =
      'Semua riwayat gambar berhasil dihapus.';

  } catch (error) {
    alert('Gagal menghapus semua riwayat.');
  }
}

// INITIALIZE
async function initialize() {
  render();

  try {
    await openDatabase();

    const savedImages = await loadImages();

    generated = savedImages
      .sort((a, b) => b.id - a.id)
      .map(item => ({
        ...item,
        imageUrl: item.blob
          ? URL.createObjectURL(item.blob)
          : item.imageUrl
      }));

    render();

    document.querySelector('#status').textContent =
      'Riwayat gambar berhasil dimuat.';

  } catch (error) {
    console.error('Database error:', error);

    document.querySelector('#status').textContent =
      'Penyimpanan riwayat tidak tersedia.';
  }
}

initialize();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .catch(error => console.log(error));
  });
}
