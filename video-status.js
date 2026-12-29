
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({
      error: 'Method tidak diizinkan.'
    });
  }

  const apiKey = process.env.MAGIC_HOUR_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: 'API Key Magic Hour belum tersedia.'
    });
  }

  try {
    const { projectId } = req.body || {};

    if (
      typeof projectId !== 'string' ||
      !/^[a-zA-Z0-9_-]+$/.test(projectId)
    ) {
      return res.status(400).json({
        error: 'Project ID tidak valid.'
      });
    }

    const response = await fetch(
      `https://api.magichour.ai/v1/video-projects/${encodeURIComponent(projectId)}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Accept': 'application/json'
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.message || data.error || 'Gagal memeriksa video.'
      });
    }

    const downloads = Array.isArray(data.downloads)
      ? data.downloads.map(file => ({
          url: file.url,
          expiresAt: file.expires_at || null
        }))
      : [];

    return res.status(200).json({
      success: true,
      projectId: data.id,
      status: data.status,
      downloads,
      error: data.error || null
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message || 'Kesalahan server.'
    });
  }
}
