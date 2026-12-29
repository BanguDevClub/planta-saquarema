import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const nodeModules = join(root, "node_modules");

if (existsSync(nodeModules)) {
  console.log("Removendo node_modules/...");
  rmSync(nodeModules, { recursive: true, force: true });
}

console.log("Reinstalando dependências com bun install...");
const install = Bun.spawnSync(["bun", "install"], {
  cwd: root,
  stdio: ["inherit", "inherit", "inherit"],
});

process.exit(install.exitCode ?? 0);
