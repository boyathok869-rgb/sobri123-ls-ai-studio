import './style.css';

const app = document.querySelector('#app');
let mode = 'image';
let currentUser = null;
let generated = [];
const icon = `<span class="brand-mark">LS</span>`;
function render(){
 app.innerHTML = `
 <header class="topbar"><div class="brand">${icon}<div><b>LS AI STUDIO</b><small>CREATE YOUR AI WORLD</small></div></div>
 <button class="ghost" id="authBtn">${currentUser ? 'Keluar' : 'Masuk'}</button></header>
 <main>
  <section class="hero"><p class="eyebrow">YOUR CREATIVE AI WORKSPACE</p><h1>Wujudkan imajinasimu<span>.</span></h1><p class="muted">Buat gambar dan video dengan bantuan AI dalam satu studio.</p></section>
  <section class="workspace">
   <div class="tabs"><button class="${mode==='image'?'active':''}" data-mode="image">✦ AI IMAGE</button><button class="${mode==='video'?'active':''}" data-mode="video">▶ AI VIDEO</button></div>
   <label for="prompt">DESKRIPSI KARYA</label><textarea id="prompt" placeholder="${mode==='image'?'Contoh: studio musik futuristik, pencahayaan emas sinematik...':'Contoh: kamera bergerak perlahan mengelilingi mobil sport di malam hari...'}"></textarea>
   <div class="controls"><div><label for="model">MODEL / LAYANAN</label><select id="model"><option value="demo">Mode demo (tampilan)</option></select></div><div><label for="ratio">RASIO</label><select id="ratio"><option>1:1</option><option>16:9</option><option>9:16</option><option>4:5</option></select></div></div>
   <button class="gold-btn" id="generate">GENERATE ${mode.toUpperCase()} <span>→</span></button>
   <p class="notice" id="status">Mode demo aktif. Hubungkan penyedia AI untuk membuat hasil sungguhan.</p>
  </section>
  <section class="result"><div class="section-head"><div><p class="eyebrow">YOUR CREATIONS</p><h2>Hasil karya</h2></div><span class="count">${generated.length} item</span></div>
<div id="gallery" class="gallery">
${generated.length ? generated.map(x => `
  <article class="tile">
    ${x.imageUrl
      ? `<img src="${x.imageUrl}" alt="${escapeHtml(x.prompt)}" style="width:100%;height:auto;border-radius:12px;">`
      : `<div class="tile-art">${x.type === 'image' ? '✦' : '▶'}</div>`
    }
    <p>${escapeHtml(x.prompt)}</p>
    <small>${x.type.toUpperCase()}${x.imageUrl ? ' · AI GENERATED' : ' · DEMO'}</small>
  </article>
`).join('') : '<div class="empty">Hasil karyamu akan tampil di sini.</div>'}
</div>
</section>
  <footer>© ${new Date().getFullYear()} LS AI STUDIO · Built for creators</footer>
 </main>
 <div class="modal hidden" id="modal"><div class="modal-card"><button class="close" id="close">×</button><p class="eyebrow">ACCOUNT</p><h2>Masuk ke studio</h2><p class="muted">Form ini adalah tampilan awal. Aktifkan Firebase Authentication sebelum digunakan sebagai login sungguhan.</p><input id="email" type="email" placeholder="Email"/><input id="password" type="password" placeholder="Password"/><button class="gold-btn" id="demoLogin">Lanjutkan mode demo</button></div></div>`;
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;render()});
 document.querySelector('#generate').onclick=generate;
 document.querySelector('#authBtn').onclick=()=> currentUser ? (currentUser=null,render()) : document.querySelector('#modal').classList.remove('hidden');
 document.querySelector('#close').onclick=()=>document.querySelector('#modal').classList.add('hidden');
 document.querySelector('#demoLogin').onclick=()=>{const email=document.querySelector('#email').value.trim();if(!email){alert('Masukkan email untuk mode demo.');return;}currentUser=email;render()};
}
function escapeHtml(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

async function generate(){

async function generate(){
  const prompt = document.querySelector('#prompt').value.trim();
  const status = document.querySelector('#status');
  const btn = document.querySelector('#generate');

  if(!prompt){
    status.textContent = 'Tulis deskripsi terlebih dahulu.';
    return;
  }

  if(!window.puter){
    status.textContent = 'Puter.js belum berhasil dimuat. Muat ulang halaman.';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'MEMPROSES...';
  status.textContent = 'Menghubungkan ke Puter AI...';

  try {
    const image = await puter.ai.txt2img(prompt, true);

    generated.unshift({
      type: 'image',
      prompt,
      imageUrl: image.src
    });

    render();

    document.querySelector('#status').textContent =
      'Tes Puter.js berhasil! Ini gambar contoh.';

  } catch(e) {
    status.textContent = 'Gagal: ' + (e.message || 'Terjadi kesalahan.');
  } finally {
    const b = document.querySelector('#generate');
    if(b){
      b.disabled = false;
      b.innerHTML = `GENERATE ${mode.toUpperCase()} <span>→</span>`;
    }
  }
}


      render();

      document.querySelector('#status').textContent =
        data.message || 'Gambar berhasil dibuat!';
    } else {
      status.textContent = data.message || 'Hasil belum tersedia.';
    }

  } catch(e) {
    status.textContent = e.message;
  } finally {
    const b = document.querySelector('#generate');
    if(b){
      b.disabled = false;
      b.innerHTML = `GENERATE ${mode.toUpperCase()} <span>→</span>`;
    }
  }
}

render();
if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
