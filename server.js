import "dotenv/config";
import express from "express";
import OpenAI from "openai";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.set("trust proxy", 1);
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));

const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

// Limite : 10 demandes par minute et par visiteur
const hits = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [ip, t] of hits) if (t.every((x) => now - x > 60000)) hits.delete(ip);
}, 60000).unref();
function limiter(req, res, next) {
  const now = Date.now();
  const recent = (hits.get(req.ip) || []).filter((t) => now - t < 60000);
  if (recent.length >= 10)
    return res.status(429).json({ error: "Trop de demandes. Réessayez dans une minute." });
  recent.push(now);
  hits.set(req.ip, recent);
  next();
}

const SYSTEM =
  "Tu es ViralBoost AI, un expert en marketing pour les petits commerçants et entrepreneurs " +
  "d'Afrique francophone. Tu écris en français simple, concret et vendeur, sans jargon. " +
  "Tu n'inventes jamais de prix, de promotions ni de caractéristiques que l'utilisateur n'a pas donnés.";

const clean = (v, n = 400) => String(v ?? "").trim().slice(0, n);

const PROMPTS = {
  ad: (f) =>
    `Crée 3 variantes de publicité pour ${clean(f.plateforme, 40)}.\nProduit : ${clean(f.produit)}\n` +
    `Client visé : ${clean(f.cible)}\nTon : ${clean(f.ton, 40)}\n` +
    `Pour chaque variante : une accroche courte, le texte (3 à 5 lignes) et un appel à l'action clair.`,
  social: (f) =>
    clean(f.plateforme, 20) === "TikTok"
      ? `Écris un script TikTok de 20 à 30 secondes.\nSujet : ${clean(f.sujet)}\nTon : ${clean(f.ton, 40)}\n` +
        `Donne : l'accroche des 3 premières secondes, les scènes à filmer, la phrase finale, 5 hashtags.`
      : `Écris une publication Instagram.\nSujet : ${clean(f.sujet)}\nTon : ${clean(f.ton, 40)}\n` +
        `Donne : la légende avec emojis, 8 hashtags, et une idée de photo ou vidéo à publier.`,
  product: (f) =>
    `Rédige une fiche produit.\nNom : ${clean(f.nom)}\nCaractéristiques : ${clean(f.details)}\nClient visé : ${clean(f.cible)}\n` +
    `Donne : un titre accrocheur, une description courte (2 phrases), une description complète, 4 points forts.`,
};

app.get("/api/status", (_req, res) => res.json({ ai: Boolean(client) }));

app.post("/api/generate", limiter, async (req, res) => {
  if (!client)
    return res.status(503).json({ error: "L'IA n'est pas encore activée sur ce serveur." });
  try {
    const { tool, fields, messages } = req.body || {};
    let chat;
    if (tool === "assistant") {
      if (!Array.isArray(messages) || !messages.length) throw new Error("bad");
      chat = messages.slice(-10).map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: clean(m.content, 1000),
      }));
    } else if (PROMPTS[tool]) {
      chat = [{ role: "user", content: PROMPTS[tool](fields || {}) }];
    } else throw new Error("bad");

    const r = await client.chat.completions.create({
      model: MODEL,
      temperature: 0.8,
      max_tokens: 900,
      messages: [{ role: "system", content: SYSTEM }, ...chat],
    });
    res.json({ text: r.choices[0]?.message?.content?.trim() || "" });
  } catch (e) {
    if (e.message === "bad") return res.status(400).json({ error: "Demande invalide." });
    console.error("OpenAI:", e.status || "", e.message);
    res.status(502).json({ error: "Le service IA ne répond pas. Réessayez dans un instant." });
  }
});

app.listen(process.env.PORT || 3000, () =>
  console.log(`ViralBoost AI prêt — IA ${client ? "activée" : "désactivée (clé manquante)"}`)
);
