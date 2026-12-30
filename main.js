
import './style.css';

const app = document.querySelector('#app');
if (!app) throw new Error('Elemen #app tidak ditemukan di index.html.');

const DB_NAME = 'LS_AI_STUDIO_DB';
const DB_VERSION = 1;
const STORE_NAME = 'images';
const VIDEO_POLL_INTERVAL = 5000;
const VIDEO_POLL_LIMIT = 120;

let mode = 'image';
let currentUser = null;
let generated = [];
let db = null;
let favoriteFilter = 'all';
let isGenerating = false;
let activeVideoRequest = false;

const icon = '<span class="brand-mark">LS</span>';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

function setStatus(message, isError = false) {
  const status = document.querySelector('#status');
  if (status) {
    status.textContent = message;
    status.classList.toggle('error', isError);
  }
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('Browser ini tidak mendukung penyimpanan riwayat.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Database gagal dibuka.'));
  });
}

function saveImage(item) {
  return new Promise((resolve, reject) => {
    if (!db) return reject(new Error('Database belum siap.'));

    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).put(item);

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Gagal menyimpan karya.'));
    transaction.onabort = () => reject(transaction.error || new Error('Penyimpanan dibatalkan.'));
  });
}

function loadImages() {
  return new Promise((resolve, reject) => {
    if (!db) return resolve([]);

    const transaction = db.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).getAll();

    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error || new Error('Gagal membaca riwayat.'));
  });
}

function removeImageFromDatabase(id) {
  return new Promise((resolve, reject) => {
    if (!db) return resolve();

    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).delete(id);

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Gagal menghapus karya.'));
  });
}

function clearImageDatabase() {
  return new Promise((resolve, reject) => {
    if (!db) return resolve();

    const transaction = db.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).clear();

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('Gagal menghapus riwayat.'));
  });
}

function render() {
  const shown = favoriteFilter === 'favorites'
    ? generated.filter((item) => item.favorite)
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
      <button class="ghost" id="authBtn" type="button">
        ${currentUser ? 'Keluar' : 'Masuk'}
      </button>
    </header>

    <main>
      <section class="hero">
        <p class="eyebrow">YOUR CREATIVE AI WORKSPACE</p>
        <h1>Wujudkan imajinasimu<span>.</span></h1>
        <p class="muted">Buat gambar dan video dengan kecerdasan buatan.</p>
      </section>

      <section class="workspace">
        <div class="tabs">
          <button class="${mode === 'image' ? 'active' : ''}" data-mode="image" type="button">
            ✦ AI IMAGE
          </button>
          <button class="${mode === 'video' ? 'active' : ''}" data-mode="video" type="button">
            ▶ AI VIDEO
          </button>
        </div>

        <label for="prompt">DESKRIPSI KARYA</label>
        <textarea id="prompt" rows="4" placeholder="Contoh: studio musik mewah dengan pencahayaan emas sinematik...">${escapeHtml(window.currentPrompt || '')}</textarea>

        <div class="controls">
          <div>
            <label for="model">MODEL / LAYANAN</label>
            <select id="model">
              ${mode === 'image'
                ? '<option value="puter">Puter.js AI Image</option>'
                : '<option value="magichour">Magic Hour LTX 2.5</option>'}
            </select>
          </div>

          <div>
            <label for="ratio">RASIO GAMBAR / VIDEO</label>
            <select id="ratio">
              <option value="1:1">1:1 – Persegi</option>
              <option value="16:9" selected>16:9 – YouTube</option>
              <option value="9:16">9:16 – TikTok / Shorts</option>
              <option value="4:5">4:5 – Instagram</option>
            </select>
          </div>
        </div>

        ${mode === 'video'
          ? '<p class="notice">Durasi video: 5 detik · Resolusi: 480p · Audio tidak aktif. Proses menggunakan kredit Magic Hour.</p>'
          : ''}

        <button class="gold-btn" id="generate" type="button" ${isGenerating ? 'disabled' : ''}>
          ${isGenerating ? 'SEDANG MEMPROSES...' : `GENERATE ${mode.toUpperCase()} →`}
        </button>

        <p class="notice" id="status">Siap membuat karya baru.</p>
      </section>

      <section class="result">
        <div class="section-head">
          <div>
            <p class="eyebrow">YOUR CREATIONS</p>
            <h2>Riwayat karya</h2>
          </div>
          <span class="count">${generated.length} item</span>
        </div>

        <div class="tabs filter-tabs">
          <button id="showAll" class="${favoriteFilter === 'all' ? 'active' : ''}" type="button">
            SEMUA KARYA
          </button>
          <button id="showFavorites" class="${favoriteFilter === 'favorites' ? 'active' : ''}" type="button">
            ⭐ FAVORIT (${generated.filter((item) => item.favorite).length})
          </button>
        </div>

        ${generated.length
          ? '<button class="ghost clear-btn" id="clearAll" type="button">HAPUS SEMUA RIWAYAT</button>'
          : ''}

        <div id="gallery" class="gallery">
          ${shown.length
            ? shown.map((item) => `
              <article class="tile">
                ${item.type === 'video'
                  ? `<video class="result-video" src="${escapeHtml(item.videoUrl)}" controls playsinline preload="metadata"></video>`
                  : `<img class="result-image" src="${escapeHtml(item.imageUrl)}" alt="Hasil gambar AI" data-zoom="${escapeHtml(item.imageUrl)}">`}

                <small>${item.type === 'video' ? 'AI VIDEO' : 'AI IMAGE'} · ${escapeHtml(item.ratio || '')}</small>
                <p class="tile-prompt">${escapeHtml(item.prompt || '')}</p>

                <button class="gold-btn" data-favorite="${escapeHtml(item.id)}" type="button">
                  ${item.favorite ? '⭐ HAPUS FAVORIT' : '☆ TAMBAHKAN FAVORIT'}
                </button>

                <button class="ghost" data-download="${escapeHtml(item.id)}" type="button">
                  DOWNLOAD ${item.type === 'video' ? 'VIDEO' : 'GAMBAR'} ↓
                </button>

                <button class="ghost" data-delete="${escapeHtml(item.id)}" type="button">
                  HAPUS KARYA
                </button>
              </article>
            `).join('')
            : `<div class="empty">${favoriteFilter === 'favorites' ? 'Belum ada karya favorit.' : 'Belum ada riwayat karya.'}</div>`}
        </div>
      </section>

      <footer>© ${new Date().getFullYear()} LS AI STUDIO · Built for creators</footer>
    </main>

    <div class="image-viewer hidden" id="imageViewer">
      <button class="close" id="closeViewer" type="button">×</button>
      <img id="zoomedImage" src="" alt="Gambar diperbesar">
    </div>

    <div class="modal hidden" id="modal">
      <div class="modal-card">
        <button class="close" id="closeModal" type="button">×</button>
        <p class="eyebrow">ACCOUNT</p>
        <h2>Masuk ke studio</h2>
        <p class="muted">Login demo sementara.</p>
        <input id="email" type="email" placeholder="Email">
        <input id="password" type="password" placeholder="Password">
        <button class="gold-btn" id="demoLogin" type="button">Lanjutkan mode demo</button>
      </div>
    </div>
  `;

  bindEvents();
}

function bindEvents() {
  document.querySelectorAll('[data-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      window.currentPrompt = document.querySelector('#prompt')?.value || '';
      mode = button.dataset.mode;
      render();
    });
  });

  document.querySelector('#generate')?.addEventListener('click', generate);

  document.querySelector('#showAll')?.addEventListener('click', () => {
    favoriteFilter = 'all';
    render();
  });

  document.querySelector('#showFavorites')?.addEventListener('click', () => {
    favoriteFilter = 'favorites';
    render();
  });

  document.querySelector('#clearAll')?.addEventListener('click', clearAllImages);

  document.querySelector('#authBtn')?.addEventListener('click', () => {
    if (currentUser) {
      currentUser = null;
      render();
    } else {
      document.querySelector('#modal')?.classList.remove('hidden');
    }
  });

  document.querySelector('#closeModal')?.addEventListener('click', () => {
    document.querySelector('#modal')?.classList.add('hidden');
  });

  document.querySelector('#demoLogin')?.addEventListener('click', () => {
    currentUser = document.querySelector('#email')?.value.trim() || 'Pengguna demo';
    document.querySelector('#modal')?.classList.add('hidden');
    render();
  });

  document.querySelector('#closeViewer')?.addEventListener('click', closeViewer);

  document.querySelectorAll('[data-favorite]').forEach((button) => {
    button.addEventListener('click', () => toggleFavorite(button.dataset.favorite));
  });

  document.querySelectorAll('[data-delete]').forEach((button) => {
    button.addEventListener('click', () => deleteImage(button.dataset.delete));
  });

  document.querySelectorAll('[data-download]').forEach((button) => {
    button.addEventListener('click', () => downloadItem(button.dataset.download));
  });

  document.querySelectorAll('[data-zoom]').forEach((img) => {
    img.addEventListener('click', () => openViewer(img.dataset.zoom));
  });
}

async function generate() {
  if (isGenerating) return;

  const prompt = document.querySelector('#prompt')?.value.trim() || '';
  const ratio = document.querySelector('#ratio')?.value || '16:9';

  if (!prompt) {
    setStatus('Tulis deskripsi karya terlebih dahulu.', true);
    return;
  }

  isGenerating = true;
  window.currentPrompt = prompt;
  render();

  setStatus(mode === 'image'
    ? 'Menghubungkan ke Puter AI...'
    : 'Mengirim permintaan ke Magic Hour...');

  try {
    if (mode === 'image') {
      await generateImage(prompt, ratio);
    } else {
      await generateVideo(prompt, ratio);
    }
  } catch (error) {
    console.error(error);
    setStatus(error.message || 'Terjadi kesalahan saat membuat karya.', true);
  } finally {
    isGenerating = false;
    render();
  }
}

async function generateImage(prompt, ratio) {
  if (!window.puter?.ai?.txt2img) {
    throw new Error('Puter AI belum siap. Periksa koneksi internet dan script Puter di index.html.');
  }

  const image = await window.puter.ai.txt2img(prompt, {
    aspect_ratio: ratio
  });

  const imageUrl = typeof image === 'string' ? image : image?.src;
  if (!imageUrl) throw new Error('Puter tidak mengembalikan gambar.');

  const item = {
    id: makeId(),
    type: 'image',
    prompt,
    ratio,
    imageUrl,
    favorite: false,
    createdAt: Date.now()
  };

  generated.unshift(item);
  await saveImage(item);
  setStatus('Gambar berhasil dibuat dan disimpan.');
}

async function generateVideo(prompt, ratio) {
  if (!['16:9', '9:16', '1:1'].includes(ratio)) {
    throw new Error('Untuk video, pilih rasio 16:9, 9:16, atau 1:1.');
  }

  if (activeVideoRequest) return;
  activeVideoRequest = true;

  try {
    const response = await fetch('/api/generate-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, ratio, duration: 5 })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || `Server video error (${response.status}).`);
    }

    if (!data.projectId) {
      throw new Error('Server tidak mengirim Project ID video.');
    }

    const creditInfo = Number.isFinite(Number(data.creditsCharged))
      ? ` Kredit terpakai: ${data.creditsCharged}.`
      : '';

    setStatus(`Permintaan video diterima.${creditInfo} Menunggu proses render...`);

    for (let attempt = 0; attempt < VIDEO_POLL_LIMIT; attempt += 1) {
      await wait(VIDEO_POLL_INTERVAL);

      const statusResponse = await fetch('/api/video-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: data.projectId })
      });

      const statusData = await statusResponse.json().catch(() => ({}));

      if (!statusResponse.ok) {
        throw new Error(statusData.error || `Gagal memeriksa status video (${statusResponse.status}).`);
      }

      if (statusData.status === 'complete') {
        const videoUrl = statusData.downloads?.find((file) => file?.url)?.url;

        if (!videoUrl) {
          throw new Error('Video selesai, tetapi tautan unduhan tidak tersedia.');
        }

        const item = {
          id: makeId(),
          type: 'video',
          prompt,
          ratio,
          videoUrl,
          favorite: false,
          createdAt: Date.now()
        };

        generated.unshift(item);
        await saveImage(item);
        setStatus('Video berhasil dibuat dan disimpan.');
        return;
      }

      if (statusData.status === 'error' || statusData.status === 'canceled') {
        const detail = typeof statusData.error === 'string'
          ? statusData.error
          : statusData.error?.message;

        throw new Error(detail || `Proses video berakhir dengan status ${statusData.status}.`);
      }

      setStatus(`Status video: ${statusData.status || 'diproses'} (${attempt + 1}/${VIDEO_POLL_LIMIT})...`);
    }

    throw new Error('Proses video belum selesai setelah 10 menit. Periksa kembali riwayat proyek di Magic Hour.');
  } finally {
    activeVideoRequest = false;
  }
}

function makeId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function toggleFavorite(id) {
  const item = generated.find((entry) => String(entry.id) === String(id));
  if (!item) return;

  item.favorite = !item.favorite;

  try {
    await saveImage(item);
    render();
    setStatus(item.favorite
      ? 'Berhasil ditambahkan ke favorit.'
      : 'Berhasil dihapus dari favorit.');
  } catch (error) {
    item.favorite = !item.favorite;
    setStatus(error.message, true);
  }
}

async function deleteImage(id) {
  const item = generated.find((entry) => String(entry.id) === String(id));
  if (!item || !window.confirm('Hapus karya ini dari riwayat?')) return;

  try {
    await removeImageFromDatabase(item.id);
    generated = generated.filter((entry) => entry.id !== item.id);
    render();
    setStatus('Karya berhasil dihapus.');
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function clearAllImages() {
  if (!generated.length || !window.confirm('Hapus semua riwayat karya?')) return;

  try {
    await clearImageDatabase();
    generated = [];
    favoriteFilter = 'all';
    render();
    setStatus('Semua riwayat berhasil dihapus.');
  } catch (error) {
    setStatus(error.message, true);
  }
}

function downloadItem(id) {
  const item = generated.find((entry) => String(entry.id) === String(id));
  if (!item) return;

  const url = item.type === 'video' ? item.videoUrl : item.imageUrl;

  if (!url) {
    setStatus('File tidak memiliki tautan unduhan.', true);
    return;
  }

  const link = document.createElement('a');
  link.href = url;
  link.download = `ls-ai-studio-${item.type}-${item.id}.${item.type === 'video' ? 'mp4' : 'png'}`;
  link.target = '_blank';
  link.rel = 'noopener';

  document.body.appendChild(link);
  link.click();
  link.remove();
}

function openViewer(src) {
  const viewer = document.querySelector('#imageViewer');
  const image = document.querySelector('#zoomedImage');

  if (!viewer || !image) return;

  image.src = src;
  viewer.classList.remove('hidden');
}

function closeViewer() {
  const viewer = document.querySelector('#imageViewer');
  const image = document.querySelector('#zoomedImage');

  viewer?.classList.add('hidden');
  if (image) image.src = '';
}

async function initialize() {
  render();

  try {
    db = await openDatabase();
    generated = await loadImages();
    generated.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    render();
    setStatus('Studio siap digunakan.');
  } catch (error) {
    console.error('Database:', error);
    setStatus('Studio siap, tetapi penyimpanan riwayat tidak tersedia: ' + error.message, true);
  }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.warn('Service worker tidak dapat didaftarkan:', error);
    });
  }
}

initialize();
