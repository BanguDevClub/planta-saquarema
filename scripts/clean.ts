import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const targets = ["dist", "coverage", ".bun-cache"];

for (const rel of targets) {
  const full = join(root, rel);
  if (existsSync(full)) {
    rmSync(full, { recursive: true, force: true });
    console.log(`Removido: ${rel}/`);
  }
}

console.log("Limpeza concluída.");
