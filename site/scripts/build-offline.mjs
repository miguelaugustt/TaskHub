import { readdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

// Inclui rotas carregadas sob demanda e recursos públicos. Nunca armazena
// chamadas da API nem respostas de autenticação no cache da interface.
const paths = [];
const hash = createHash("sha256");
for (const entry of await readdir("dist", {
  recursive: true,
  withFileTypes: true,
})) {
  if (!entry.isFile() || entry.name === "sw.js") continue;
  const file = entry.parentPath + "/" + entry.name;
  const url = file.replaceAll("\\", "/").slice("dist".length);
  paths.push(url);
  hash.update(url).update(await readFile(file));
}
const worker = await readFile("scripts/offline-worker.js", "utf8");
const version = hash.update(worker).digest("hex").slice(0, 16);
await writeFile(
  "dist/sw.js",
  `const cacheName = "taskhub-ui-${version}";
const files = ${JSON.stringify(paths)};
${worker}`,
);
