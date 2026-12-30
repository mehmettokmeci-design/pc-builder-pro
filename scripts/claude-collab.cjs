// Send an explicitly selected development task and files to Claude.
// Run locally. No API requests are made by the website.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const [task, ...files] = process.argv.slice(2);

async function main() {
  if (!task || !files.length) {
    throw new Error('Kullanım: node scripts/claude-collab.cjs "Görev" dosya.js [dosya.css ...]');
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY ortam değişkeni tanımlı değil.");
  }
  let size = 0;
  const context = files.map(file => {
    const absolute = fs.realpathSync(path.resolve(root, file));
    const relative = path.relative(root, absolute);
    if (relative.startsWith("..") || path.isAbsolute(relative) ||
        !/^(index\.html|README\.md|src[\\/](scripts|styles)[\\/][\w.-]+\.(js|css))$/i.test(relative)) {
      throw new Error("Bu araç yalnızca belirtilen proje kaynak dosyalarını kabul eder.");
    }
    const content = fs.readFileSync(absolute, "utf8");
    size += Buffer.byteLength(content);
    if (size > 100000) throw new Error("Seçilen dosyalar toplam 100 KB sınırını aşıyor.");
    return "DOSYA " + relative + "\n" + content;
  });
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2026-10-21"
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6",
      max_tokens: 2048,
      system: "PC Builder Pro geliştirme ortağı olarak öneriler ve uygulanabilir kod değişiklikleri üret. Yanıtını Türkçe yaz. Dosyalara doğrudan erişimin yok.",
      messages: [{role: "user", content: "Görev: " + task + "\n\n" + context.join("\n\n")}]
    }),
    signal: AbortSignal.timeout(120000)
  });
  if (!response.ok) throw new Error("Claude API isteği başarısız. HTTP " + response.status);
  const result = await response.json();
  const answer = (result.content || []).filter(block => block.type === "text").map(block => block.text).join("\n");
  if (!answer) throw new Error("Claude metin yanıtı döndürmedi.");
  process.stdout.write(answer + "\n");
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
