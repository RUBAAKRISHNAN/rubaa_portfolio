#!/usr/bin/env node
/**
 * Runs the Row Level Security test-suite against a throwaway local PostgreSQL
 * cluster (no Docker, no Supabase account needed).
 *
 *   1. initdb a temporary cluster in the OS temp dir
 *   2. start it on a free port
 *   3. apply supabase/tests/supabase_shim.sql, the migrations, and seed.sql
 *   4. run supabase/tests/rls_tests.sql
 *   5. stop the cluster and delete it
 *
 * Requires PostgreSQL 15+ binaries. Set PG_BIN to their folder if they are
 * not on PATH (e.g. "C:\\Program Files\\PostgreSQL\\17\\bin").
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const isWin = process.platform === "win32";
const exe = (name) => (isWin ? `${name}.exe` : name);

function findPgBin() {
  if (process.env.PG_BIN) return process.env.PG_BIN;
  const candidates = [];
  if (isWin) {
    const base = "C:\\Program Files\\PostgreSQL";
    if (existsSync(base)) {
      for (const v of readdirSync(base).sort().reverse()) candidates.push(path.join(base, v, "bin"));
    }
  } else {
    candidates.push("/usr/lib/postgresql/17/bin", "/usr/lib/postgresql/16/bin", "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin");
  }
  return candidates.find((dir) => existsSync(path.join(dir, exe("initdb")))) ?? "";
}

const bin = findPgBin();
const tool = (name) => (bin ? path.join(bin, exe(name)) : name);

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, { encoding: "utf8", ...opts });
  if (res.error) throw res.error;
  return res;
}

const dataDir = mkdtempSync(path.join(tmpdir(), "portfolio-rls-"));
const port = String(55000 + Math.floor(Math.random() * 2000));
let started = false;

function cleanup() {
  if (started) run(tool("pg_ctl"), ["-D", dataDir, "-m", "immediate", "-w", "stop"], { stdio: "ignore" });
  rmSync(dataDir, { recursive: true, force: true });
}

try {
  let r = run(tool("initdb"), ["-D", dataDir, "-U", "postgres", "--auth=trust", "-E", "UTF8", "--no-locale"]);
  if (r.status !== 0) throw new Error(`initdb failed:\n${r.stderr}`);

  // stdio must be ignored: the postmaster inherits the handles, and on Windows
  // spawnSync would otherwise wait for the server process to exit.
  r = run(tool("pg_ctl"), ["-D", dataDir, "-o", `-p ${port} -c listen_addresses=localhost`, "-l", path.join(dataDir, "log.txt"), "-w", "start"], {
    stdio: "ignore",
  });
  if (r.status !== 0) throw new Error(`pg_ctl start failed (status ${r.status}); see ${path.join(dataDir, "log.txt")}`);
  started = true;

  const psql = (file) =>
    run(tool("psql"), ["-h", "localhost", "-p", port, "-U", "postgres", "-d", "postgres", "-q", "-t", "-v", "ON_ERROR_STOP=1", "-f", file], {
      env: { ...process.env, PGCLIENTENCODING: "UTF8" },
    });

  const migrationsDir = path.join(root, "supabase", "migrations");
  const files = [
    path.join(root, "supabase", "tests", "supabase_shim.sql"),
    ...readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort().map((f) => path.join(migrationsDir, f)),
    path.join(root, "supabase", "seed.sql"),
  ];
  for (const file of files) {
    const res = psql(file);
    if (res.status !== 0) throw new Error(`Failed applying ${path.relative(root, file)}:\n${res.stderr}`);
    console.log(`applied ${path.relative(root, file)}`);
  }

  const res = psql(path.join(root, "supabase", "tests", "rls_tests.sql"));
  const out = `${res.stdout}\n${res.stderr}`
    .split(/\r?\n/)
    .map((l) => l.replace(/^psql:.*?NOTICE:\s*/, "").replace(/^NOTICE:\s*/, ""))
    .filter((l) => l.trim())
    .join("\n");
  console.log(out);
  if (res.status !== 0 || !out.includes("ALL RLS TESTS PASSED")) {
    console.error("\nRLS tests FAILED");
    process.exitCode = 1;
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
} finally {
  cleanup();
}
