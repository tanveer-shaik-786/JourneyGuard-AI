import { spawn } from "node:child_process";
import path from "node:path";
import { provisionModel } from "./provision-model.mjs";

async function main() {
  try {
    await provisionModel({ strict: false });
  } catch (error) {
    console.error(
      `[start-prod] Model provisioning failed: ${error instanceof Error ? error.message : String(error)}`
    );
    process.exit(1);
  }

  const port = process.env.PORT || "3000";
  const host = process.env.HOSTNAME || "0.0.0.0";
  const nextBin = path.resolve(
    process.cwd(),
    "node_modules",
    "next",
    "dist",
    "bin",
    "next"
  );

  console.log(`[start-prod] Starting Next.js server on ${host}:${port}...`);

  const child = spawn(
    process.execPath,
    [nextBin, "start", "-H", host, "-p", port],
    {
      stdio: "inherit",
      env: process.env,
    }
  );

  const forwardSignal = (signal) => {
    if (!child.killed) {
      child.kill(signal);
    }
  };

  process.on("SIGTERM", () => forwardSignal("SIGTERM"));
  process.on("SIGINT", () => forwardSignal("SIGINT"));

  child.on("exit", (code, signal) => {
    if (signal) {
      process.exit(1);
    }
    process.exit(code ?? 0);
  });
}

main();
