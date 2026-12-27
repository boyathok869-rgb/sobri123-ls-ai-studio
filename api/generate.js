
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method tidak diizinkan."
    });
  }

  try {
    const { type, prompt } = req.body || {};

    if (!["image", "video"].includes(type) || !prompt?.trim()) {
      return res.status(400).json({
        message: "Jenis karya atau prompt tidak valid."
      });
    }

    const providerUrl =
      type === "image"
        ? process.env.IMAGE_PROVIDER_URL
        : process.env.VIDEO_PROVIDER_URL;

    if (!providerUrl) {
      return res.status(503).json({
        message: `Generator ${type === "image" ? "gambar" : "video"} belum dihubungkan ke penyedia AI.`
      });
    }

    return res.status(501).json({
      message: "Penyedia AI sudah dikonfigurasi, tetapi integrasi khusus penyedia belum dibuat."
    });

  } catch (error) {
    return res.status(500).json({
      message: "Terjadi kesalahan pada server."
    });
  }
}
