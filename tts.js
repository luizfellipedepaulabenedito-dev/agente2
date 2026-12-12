// Função serverless (Vercel). A chave fica só aqui, lida da variável de ambiente.
const VOICE_ID = "NFmEzNOony1UsEJGXLth";
const LIMITE = 2000; // máximo de caracteres por áudio (protege seus créditos)

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ erro: "Use POST" });

  // aceita só chamadas vindas do próprio site
  let origem = "";
  try { origem = new URL(req.headers.origin).host; } catch {}
  if (origem !== req.headers.host) return res.status(403).json({ erro: "Origem não permitida" });

  const chave = process.env.ELEVENLABS_API_KEY;
  if (!chave) return res.status(500).json({ erro: "ELEVENLABS_API_KEY não configurada" });

  const texto = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!texto) return res.status(400).json({ erro: "Texto vazio" });
  if (texto.length > LIMITE) return res.status(413).json({ erro: "Texto longo demais" });

  try {
    const r = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/stream?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: { "xi-api-key": chave, "Content-Type": "application/json" },
        body: JSON.stringify({ text: texto, model_id: "eleven_flash_v2_5", language_code: "pt" }),
        signal: AbortSignal.timeout(9000)
      }
    );
    if (!r.ok) {
      console.error("ElevenLabs", r.status, await r.text()); // detalhe só no log do servidor
      return res.status(502).json({ erro: "Falha na ElevenLabs", status: r.status });
    }
    const audio = Buffer.from(await r.arrayBuffer());
    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).send(audio);
  } catch (e) {
    console.error("TTS", e.message);
    return res.status(502).json({ erro: "Falha ao gerar áudio" });
  }
};
