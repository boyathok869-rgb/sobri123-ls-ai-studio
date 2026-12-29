
import './style.css';

const app = document.querySelector('#app');

let mode = 'image';
let currentUser = null;
let generated = [];
let db = null;
let favoriteFilter = 'all';

const icon = '<span class="brand-mark">LS</span>';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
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
    if (!db) return reject(new Error('Database belum tersedia.'));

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
    if (!db) return resolve();

    const transaction = db.transaction('images', 'readwrite');
    transaction.objectStore('images').delete(id);

    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
}

function clearImageDatabase() {
  return new Promise((resolve, reject) => {
    if (!db) return resolve();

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

  item.favorite = !item.favorite;

  try {
    if (db) await saveImage(item);
    render();

    document.querySelector('#status').textContent =
      item.favorite
        ? 'Berhasil ditambahkan ke favorit.'
        : 'Berhasil dihapus dari favorit.';
  } catch (error) {
    item.favorite = !item.favorite;
    alert('Gagal menyimpan favorit.');
  }
}

// TAMPILAN UTAMA
function render() {
  if (!app) return;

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
          Buat gambar dan video dengan kecerdasan buatan.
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
          placeholder="Contoh: studio musik mewah dengan pencahayaan emas sinematik..."></textarea>

        <div class="controls">
          <div>
            <label for="model">MODEL / LAYANAN</label>
            <select id="model">
              ${
                mode === 'image'
                  ? '<option value="puter">Puter.js AI Image</option>'
                  : '<option value="magichour">Magic Hour LTX 2.5</option>'
              }
            </select>
          </div>

          <div>
            <label for="ratio">RASIO GAMBAR / VIDEO</label>
            <select id="ratio">
              <option value="1:1">1:1 — Persegi</option>
              <option value="16:9">16:9 — YouTube</option>
              <option value="9:16">9:16 — TikTok / Shorts</option>
              <option value="4:5">4:5 — Instagram</option>
            </select>
          </div>
        </div>

        ${
          mode === 'video'
            ? '<p class="notice">Durasi video: 5 detik · Resolusi: 480p · Audio tidak aktif.</p>'
            : ''
        }

        <button class="gold-btn" id="generate">
          GENERATE ${mode.toUpperCase()} <span>→</span>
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

        <div class="tabs" style="margin-bottom:16px;">
          <button id="showAll"
            class="${favoriteFilter === 'all' ? 'active' : ''}">
            SEMUA KARYA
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
                  ${
                    item.type === 'video'
                      ? `
                        <video
                          class="result-video"
                          src="${escapeHtml(item.videoUrl)}"
                          controls
                          playsinline
                          preload="metadata"
                          style="width:100%;border-radius:12px;">
                        </video>
                        <small>AI VIDEO · ${escapeHtml(item.ratio)}</small>
                      `
                      : `
                        <img
                          class="result-image"
                          src="${escapeHtml(item.imageUrl)}"
                          alt="Hasil gambar AI"
                        />
                        <small>AI IMAGE · ${escapeHtml(item.ratio)}</small>
                      `
                  }

                  <button
                    class="gold-btn"
                    data-favorite="${item.id}"
                    style="margin-top:12px;">
                    ${item.favorite ? '⭐ HAPUS FAVORIT' : '☆ TAMBAHKAN FAVORIT'}
                  </button>

                  <button
                    class="gold-btn download-btn"
                    data-download="${item.id}"
                    style="margin-top:8px;">
                    DOWNLOAD ${item.type === 'video' ? 'VIDEO' : 'GAMBAR'} ↓
                  </button>

                  <button
                    class="ghost delete-btn"
                    data-delete="${item.id}"
                    style="margin-top:8px;">
                    HAPUS KARYA
                  </button>
                </article>
              `).join('')
              : `<div class="empty">${
                  favoriteFilter === 'favorites'
                    ? 'Belum ada karya favorit.'
                    : 'Belum ada riwayat karya.'
                }</div>`
          }
        </div>
      </section>

      <footer>
        © ${new Date().getFullYear()} LS AI STUDIO · Built for creators
      </footer>
    </main>

    <div class="image-viewer hidden" id="imageViewer">
      <button class="close" id="closeViewer">×</button>
      <img id="zoomedImage" src="" alt="Gambar diperbesar"/>
    </div>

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

  // PILIH MODE
  document.querySelectorAll('[data-mode]').forEach(button => {
    button.onclick = () => {
      mode = button.dataset.mode;
      render();
    };
  });

  document.querySelector('#generate').onclick = generate;

  // DOWNLOAD
  document.querySelectorAll('[data-download]').forEach(button => {
    button.onclick = () => {
      const id = Number(button.dataset.download);
      const index = generated.findIndex(item => item.id === id);
      if (index < 0) return;

      if (generated[index].type === 'video') {
        downloadVideo(index);
      } else {
        downloadImage(index);
      }
    };
  });

  // HAPUS
  document.querySelectorAll('[data-delete]').forEach(button => {
    button.onclick = () => deleteImage(Number(button.dataset.delete));
  });

  // FAVORIT
  document.querySelectorAll('[data-favorite]').forEach(button => {
    button.onclick = () => toggleFavorite(Number(button.dataset.favorite));
  });

  // ZOOM
  const viewer = document.querySelector('#imageViewer');
  const zoomedImage = document.querySelector('#zoomedImage');

  document.querySelectorAll('.result-image').forEach(img => {
    img.style.cursor = 'zoom-in';
    img.onclick = () => {
      zoomedImage.src = img.src;
      viewer.classList.remove('hidden');
    };
  });

  document.querySelector('#closeViewer').onclick = () => {
    viewer.classList.add('hidden');
    zoomedImage.src = '';
  };

  viewer.onclick = event => {
    if (event.target === viewer) {
      viewer.classList.add('hidden');
      zoomedImage.src = '';
    }
  };

  // FILTER
  document.querySelector('#showAll').onclick = () => {
    favoriteFilter = 'all';
    render();
  };

  document.querySelector('#showFavorites').onclick = () => {
    favoriteFilter = 'favorites';
    render();
  };

  // HAPUS SEMUA
  const clearButton = document.querySelector('#clearAll');
  if (clearButton) clearButton.onclick = clearAllImages;

  // LOGIN DEMO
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

// GENERATE IMAGE DAN VIDEO
async function generate() {
  const prompt = document.querySelector('#prompt').value.trim();
  const ratio = document.querySelector('#ratio').value;
  const status = document.querySelector('#status');
  const btn = document.querySelector('#generate');

  if (!prompt) {
    status.textContent = 'Tulis deskripsi terlebih dahulu.';
    return;
  }

  if (mode === 'video' && ratio === '4:5') {
    status.textContent =
      'Rasio 4:5 belum didukung untuk video. Pilih 1:1, 16:9, atau 9:16.';
    return;
  }

  btn.disabled = true;
  btn.textContent = mode === 'video'
    ? 'MEMBUAT VIDEO...'
    : 'MEMBUAT GAMBAR...';

  try {
    if (mode === 'video') {
      // KIRIM PERMINTAAN KE MAGIC HOUR
      status.textContent = 'Mengirim permintaan ke Magic Hour...';

      const response = await fetch('/api/generate-video', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          prompt,
          ratio,
          duration: 5
        })
      });

      const result = await response.json();

      if (!response.ok || !result.projectId) {
        throw new Error(result.error || 'Gagal mengirim permintaan video.');
      }

      const projectId = result.projectId;

      status.textContent =
        `Video sedang diproses. ID: ${projectId}. Jangan tutup halaman.`;

      // PERIKSA STATUS VIDEO
      let videoUrl = null;
      let completed = false;

      for (let attempt = 0; attempt < 120; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 5000));

        status.textContent =
          `Magic Hour sedang membuat video... (${attempt + 1}/120)`;

        const checkResponse = await fetch('/api/video-status', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ projectId })
        });

        const check = await checkResponse.json();

        if (!checkResponse.ok) {
          throw new Error(check.error || 'Gagal memeriksa status video.');
        }

        if (check.status === 'complete') {
          videoUrl = check.downloads?.[0]?.url;

          if (!videoUrl) {
            throw new Error('Video selesai tetapi alamat download tidak ditemukan.');
          }

          completed = true;
          break;
        }

        if (
          check.status === 'error' ||
          check.status === 'canceled'
        ) {
          const message = typeof check.error === 'object'
            ? check.error?.message
            : check.error;

          throw new Error(message || 'Proses video gagal.');
        }
      }

      if (!completed) {
        throw new Error(
          'Proses video belum selesai setelah 10 menit. Coba periksa lagi nanti.'
        );
      }

      // SIMPAN RIWAYAT VIDEO
      const item = {
        id: Date.now(),
        type: 'video',
        prompt,
        ratio,
        projectId,
        videoUrl,
        favorite: false
      };

      if (db) await saveImage(item);

      generated.unshift(item);
      favoriteFilter = 'all';
      render();

      document.querySelector('#status').textContent =
        'Video berhasil dibuat!';

    } else {
      // PUTER AI IMAGE
      if (!window.puter || !window.puter.ai) {
        throw new Error('Puter.js belum berhasil dimuat.');
      }

      status.textContent = 'AI sedang membuat gambar...';

      const image = await window.puter.ai.txt2img(prompt, {
        aspect_ratio: ratio
      });

      if (!image || !image.src) {
        throw new Error('Gambar tidak berhasil diterima.');
      }

      const item = {
        id: Date.now(),
        type: 'image',
        prompt,
        ratio,
        imageUrl: image.src,
        blob: null,
        favorite: false
      };

      // SIMPAN FILE GAMBAR
      try {
        const response = await fetch(image.src);
        if (response.ok) item.blob = await response.blob();
      } catch (error) {
        console.log('Blob tidak dapat disimpan:', error);
      }

      if (db) {
        try {
          await saveImage(item);
        } catch (error) {
          console.log('Riwayat tidak dapat disimpan:', error);
        }
      }

      generated.unshift({
        ...item,
        imageUrl: item.blob
          ? URL.createObjectURL(item.blob)
          : item.imageUrl
      });

      favoriteFilter = 'all';
      render();

      document.querySelector('#status').textContent =
        'Gambar berhasil dibuat!';
    }

  } catch (error) {
    console.error('Generate error:', error);

    const currentStatus = document.querySelector('#status');
    if (currentStatus) {
      currentStatus.textContent =
        'Gagal: ' + (error.message || 'Terjadi kesalahan.');
    }

  } finally {
    const currentButton = document.querySelector('#generate');

    if (currentButton) {
      currentButton.disabled = false;
      currentButton.innerHTML =
        `GENERATE ${mode.toUpperCase()} <span>→</span>`;
    }
  }
}

// DOWNLOAD IMAGE
async function downloadImage(index) {
  const item = generated[index];
  if (!item) return;

  const button = document.querySelector(
    `[data-download="${item.id}"]`
  );

  if (!button) return;

  try {
    button.disabled = true;
    button.textContent = 'MENYIAPKAN DOWNLOAD...';

    let blob = item.blob;

    if (!blob) {
      const response = await fetch(item.imageUrl);
      if (!response.ok) throw new Error('Gambar tidak bisa diunduh.');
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

// DOWNLOAD VIDEO
async function downloadVideo(index) {
  const item = generated[index];
  if (!item || !item.videoUrl) return;

  const button = document.querySelector(
    `[data-download="${item.id}"]`
  );

  if (!button) return;

  try {
    button.disabled = true;
    button.textContent = 'MENYIAPKAN VIDEO...';

    const response = await fetch(item.videoUrl);

    if (!response.ok) {
      throw new Error('Video tidak bisa diunduh.');
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `LS-AI-STUDIO-${Date.now()}.mp4`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 2000);
    button.textContent = 'DOWNLOAD BERHASIL ✓';

  } catch (error) {
    window.open(item.videoUrl, '_blank');
    button.textContent = 'BUKA VIDEO';

  } finally {
    button.disabled = false;
  }
}

// HAPUS SATU KARYA
async function deleteImage(id) {
  const item = generated.find(image => image.id === id);
  if (!item) return;

  if (!confirm('Yakin ingin menghapus karya ini?')) return;

  try {
    await removeImageFromDatabase(id);

    if (item.imageUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(item.imageUrl);
    }

    generated = generated.filter(image => image.id !== id);

    render();
    document.querySelector('#status').textContent =
      'Karya berhasil dihapus.';

  } catch (error) {
    alert('Gagal menghapus karya.');
  }
}

// HAPUS SEMUA RIWAYAT
async function clearAllImages() {
  if (!generated.length) return;

  if (!confirm('Yakin ingin menghapus SEMUA riwayat karya?')) {
    return;
  }

  try {
    await clearImageDatabase();

    generated.forEach(item => {
      if (item.imageUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(item.imageUrl);
      }
    });

    generated = [];
    favoriteFilter = 'all';

    render();
    document.querySelector('#status').textContent =
      'Semua riwayat berhasil dihapus.';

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
        type: item.type || 'image',
      
