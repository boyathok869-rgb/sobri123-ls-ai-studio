
import { InferenceClient } from "@huggingface/inference";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      message: "Method tidak diizinkan."
    });
  }

  try {
    const { type, prompt } = req.body || {};

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({
        message: "Prompt tidak boleh kosong."
      });
    }

    if (type !== "image") {
      return res.status(400).json({
        message: "Saat ini generator video belum tersedia."
      });
    }

    if (!process.env.HF_TOKEN) {
      return res.status(500).json({
        message: "HF_TOKEN belum ditemukan."
      });
    }

    const client = new InferenceClient(process.env.HF_TOKEN);

    const image = await client.textToImage({
      provider: "auto",
      model: "black-forest-labs/FLUX.1-dev",
      inputs: prompt
    });

    const buffer = Buffer.from(
      await image.arrayBuffer()
    );

    const imageUrl =
      "data:image/png;base64," + buffer.toString("base64");

    return res.status(200).json({
      message: "Gambar berhasil dibuat!",
      imageUrl: imageUrl
    });

  } catch (error) {
    console.error("Hugging Face error:", error);

    return res.status(500).json({
      message: "Gagal membuat gambar. Periksa kredit dan konfigurasi Hugging Face."
    });
  }
}
