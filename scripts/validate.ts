import { join } from "node:path";

const root = join(import.meta.dir, "..");

const steps: Array<{ name: string; cmd: string[] }> = [
  { name: "format:check", cmd: ["bun", "run", "format:check"] },
  { name: "lint", cmd: ["bun", "run", "lint"] },
  { name: "typecheck", cmd: ["bun", "run", "typecheck"] },
  { name: "check:plan", cmd: ["bun", "run", "check:plan"] },
  { name: "test", cmd: ["bun", "run", "test"] },
  { name: "build", cmd: ["bun", "run", "build"] },
];

for (const step of steps) {
  console.log(`\n==> [${step.name}]`);
  const res = Bun.spawnSync(step.cmd, {
    cwd: root,
    stdio: ["inherit", "inherit", "inherit"],
  });
  if (res.exitCode !== 0) {
    console.error(
      `\nFalha na etapa "${step.name}" (exit code ${res.exitCode}).`,
    );
    process.exit(res.exitCode ?? 1);
  }
}

console.log("\nPipeline validate concluído com sucesso!");
