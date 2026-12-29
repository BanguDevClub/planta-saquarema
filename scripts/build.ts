import { cpSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const distDir = join(root, "dist");
const publicDir = join(root, "public");

rmSync(distDir, { recursive: true, force: true });

console.log("Construindo Planta Saquarema para produção...");

const result = await Bun.build({
  entrypoints: [join(root, "index.html")],
  outdir: distDir,
  target: "browser",
  minify: true,
  sourcemap: "linked",
  naming: {
    asset: "assets/[name]-[hash].[ext]",
  },
});

if (!result.success) {
  console.error("Falha no build:");
  for (const log of result.logs) {
    console.error(log);
  }
  process.exit(1);
}

if (existsSync(publicDir)) {
  cpSync(publicDir, distDir, { recursive: true });
  console.log("Ativos públicos copiados de public/ para dist/.");
}

console.log(
  `Build concluído com sucesso (${result.outputs.length} arquivos em dist/).`,
);
for (const out of result.outputs) {
  const kb = (out.size / 1024).toFixed(1);
  console.log(`  - ${out.path.replace(`${root}/`, "")} (${kb} kB)`);
}
