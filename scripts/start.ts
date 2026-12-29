import { existsSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const distIndex = join(root, "dist", "index.html");

if (!existsSync(distIndex)) {
  console.log("dist/index.html não encontrado. Executando build primeiro...");
  const build = Bun.spawnSync(["bun", "run", "./scripts/build.ts"], {
    cwd: root,
    stdio: ["inherit", "inherit", "inherit"],
  });
  if (build.exitCode !== 0) {
    process.exit(build.exitCode ?? 1);
  }
}

const preview = Bun.spawnSync(["bun", "run", "./scripts/preview.ts"], {
  cwd: root,
  stdio: ["inherit", "inherit", "inherit"],
});
process.exit(preview.exitCode ?? 0);
