import { existsSync, statSync } from "node:fs";
import { join, normalize } from "node:path";

const root = join(import.meta.dir, "..");
const distDir = join(root, "dist");
const port = Number(process.env.PORT ?? 4173);

if (!existsSync(join(distDir, "index.html"))) {
  console.error(
    "dist/index.html não encontrado. Execute `bun run build` primeiro.",
  );
  process.exit(1);
}

const server = Bun.serve({
  port,
  fetch(req) {
    const url = new URL(req.url);
    const rawPath = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const safePath = normalize(rawPath).replace(/^(\.\.(\/|\\|$))+/, "");
    const filePath = join(distDir, safePath);

    if (
      filePath.startsWith(distDir) &&
      existsSync(filePath) &&
      statSync(filePath).isFile()
    ) {
      return new Response(Bun.file(filePath));
    }

    return new Response(Bun.file(join(distDir, "index.html")));
  },
});

console.log(`Planta Saquarema (produção) servida em ${server.url}`);
