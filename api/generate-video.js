
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Method tidak diizinkan.'
    });
  }

  const apiKey = process.env.MAGIC_HOUR_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: 'MAGIC_HOUR_API_KEY belum dipasang di Vercel.'
    });
  }

  try {
    const {
      prompt,
      ratio = '16:9',
      duration = 5
    } = req.body || {};

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({
        error: 'Prompt video wajib diisi.'
      });
    }

    if (!['16:9', '9:16', '1:1'].includes(ratio)) {
      return res.status(400).json({
        error: 'Rasio video tidak valid.'
      });
    }

    const seconds = Number(duration);

    if (!Number.isInteger(seconds) || seconds < 1 || seconds > 10) {
      return res.status(400).json({
        error: 'Durasi harus 1 sampai 10 detik.'
      });
    }

    const response = await fetch(
      'https://api.magichour.ai/v1/text-to-video',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          end_seconds: seconds,
          style: {
            prompt: prompt.trim()
          },
          aspect_ratio: ratio,
          audio: false,
          model: 'ltx-2.5',
          name: 'LS AI STUDIO Video',
          resolution: '480p'
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.message || data.error || 'Gagal membuat video.',
        details: data
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Permintaan video berhasil dikirim.',
      projectId: data.id,
      creditsCharged: data.credits_charged
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message || 'Terjadi kesalahan server.'
    });
  }
}
