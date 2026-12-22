#!/usr/bin/env node
/**
 * Read-only Story Loom development preflight.
 *
 * Inspects tool versions, lockfile identity, SQLite native modules, the
 * generated Prisma client, and database-target isolation. Verification
 * readiness fails closed unless an explicit disposable database target is
 * configured. Does not install, rebuild, generate, migrate, seed, restore,
 * or write any database.
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  realpathSync,
  statSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REQUIRED_NODE_MAJOR = 24;
const REQUIRED_PNPM_MAJOR = 10;
const DEFAULT_DATABASE_URL = "file:./prisma/dev.db";
const APP_SQLITE_PACKAGE = "better-sqlite3";
const APP_SQLITE_VERSION_PREFIX = "13.";
const ADAPTER_SQLITE_VERSION = "12.11.1";
const PRISMA_CLIENT_MARKERS = ["client.ts", "client.js", "index.js", "index.d.ts"];
const DISPOSABLE_DIR_PARTS = ["local", "verify"];

const root = process.cwd();
const scriptDir = path.dirname(fileURLToPath(import.meta.url));

const results = [];

function parseArgs(argv) {
  const flags = new Set(argv.slice(2));
  if (flags.has("--help") || flags.has("-h")) return { mode: "help" };
  if (flags.has("--inspect") && (flags.has("--verify") || flags.has("--ready"))) {
    return { mode: "invalid", error: "Use either --inspect or --verify, not both." };
  }
  if (flags.has("--inspect")) return { mode: "inspect" };
  return { mode: "verify" };
}

function usage() {
  console.log(`Story Loom read-only development preflight

Usage:
  node scripts/dev-preflight.mjs
  node scripts/dev-preflight.mjs --verify
  node scripts/dev-preflight.mjs --inspect
  node scripts/dev-preflight.mjs --help

Read-only environment inspection (--inspect) reports tools, lockfile identity,
native modules, the generated Prisma client, database precedence, and isolation
from the protected primary checkout database.

Verification readiness (default, or --verify) runs that inspection and then
fails closed unless an explicit disposable DATABASE_URL under this worktree
local/verify/ is configured and isolated.

The preflight does not install packages, rebuild native modules, generate
clients, migrate, seed, restore, or write a database. Exit code 0 means every
required check for the selected mode passed. Exit code 1 means a required
check failed or database isolation could not be established.
`);
}

function record(id, status, summary, details = []) {
  results.push({ id, status, summary, details });
}

function fail(id, summary, details = []) {
  record(id, "FAIL", summary, details);
}

function pass(id, summary, details = []) {
  record(id, "PASS", summary, details);
}

function info(id, summary, details = []) {
  record(id, "INFO", summary, details);
}

function slashPath(value) {
  return String(value).replace(/\\/g, "/");
}

function comparablePath(value) {
  const normalized = slashPath(path.normalize(value));
  return process.platform === "win32" ? normalized.toLowerCase() : normalized;
}

function realpathNative(value) {
  try {
    return realpathSync.native ? realpathSync.native(value) : realpathSync(value);
  } catch {
    try {
      return realpathSync(value);
    } catch {
      return null;
    }
  }
}

function isSqliteFileName(name) {
  return /\.(db|sqlite|sqlite3)(-wal|-shm|-journal)?$/i.test(name) || /\.db\./i.test(name);
}

function canonicalize(value) {
  const resolved = path.resolve(root, value);
  if (isSqliteFileName(path.basename(resolved))) {
    return path.normalize(path.join(canonicalize(path.dirname(resolved)), path.basename(resolved)));
  }
  let current = resolved;
  const missing = [];
  while (!existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) break;
    missing.unshift(path.basename(current));
    current = parent;
  }
  const real = existsSync(current) ? realpathNative(current) || current : current;
  return path.normalize(missing.length > 0 ? path.join(real, ...missing) : real);
}

function samePath(a, b) {
  return comparablePath(canonicalize(a)) === comparablePath(canonicalize(b));
}

function isInside(child, parent) {
  const childCmp = comparablePath(canonicalize(child));
  const parentCmp = comparablePath(canonicalize(parent));
  return childCmp === parentCmp || childCmp.startsWith(`${parentCmp}/`);
}

function sha256File(file) {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function sha256Buffer(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function run(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
    shell: false,
    windowsHide: true,
    ...options,
  });
}

function runShell(commandLine) {
  return spawnSync(commandLine, {
    cwd: root,
    encoding: "utf8",
    shell: true,
    windowsHide: true,
  });
}

function parseMajor(versionText) {
  const match = String(versionText).trim().replace(/^v/i, "").match(/^(\d+)/);
  return match ? Number(match[1]) : null;
}

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8"));
}

function loadDotEnv(file) {
  const values = {};
  if (!existsSync(file)) return values;
  const text = readFileSync(file, "utf8");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

function envValue(name, dotenv) {
  if (Object.prototype.hasOwnProperty.call(process.env, name) && process.env[name] !== undefined) {
    return { value: process.env[name], source: "process.env" };
  }
  if (Object.prototype.hasOwnProperty.call(dotenv, name)) {
    return { value: dotenv[name], source: ".env" };
  }
  return { value: undefined, source: "unset" };
}

function gitOutput(args, cwd = root) {
  const result = run("git", args, { cwd });
  if (result.status !== 0) return null;
  return (result.stdout || "").trim();
}

function fileUrlToPath(url) {
  if (!url.startsWith("file:")) {
    throw new Error(`Only SQLite file: URLs are supported (got ${url})`);
  }
  let raw = decodeURIComponent(url.slice("file:".length));
  if (raw.startsWith("///")) raw = raw.slice(2);
  else if (raw.startsWith("//localhost/")) raw = raw.slice("localhost".length + 2);
  else if (raw.startsWith("//") && /^\/\/[A-Za-z]:[\\/]/.test(raw)) raw = raw.slice(2);
  if (raw.startsWith("/") && /^\/[A-Za-z]:[\\/]/.test(raw)) raw = raw.slice(1);
  if (path.isAbsolute(raw) || /^[A-Za-z]:[\\/]/.test(raw)) {
    return path.normalize(raw);
  }
  return path.resolve(root, raw);
}

function readLibraryDir(dotenv) {
  const envLibrary = envValue("WORDLY_LIBRARY_DIR", dotenv);
  const trimmed = envLibrary.value?.trim();
  if (trimmed) {
    return {
      libraryDir: path.resolve(root, trimmed),
      source: `WORDLY_LIBRARY_DIR (${envLibrary.source})`,
    };
  }
  const settingsFile = path.join(root, "local", "library.json");
  if (!existsSync(settingsFile)) {
    return { libraryDir: null, source: "unset" };
  }
  try {
    const parsed = JSON.parse(readFileSync(settingsFile, "utf8"));
    const libraryDir =
      typeof parsed.libraryDir === "string" && parsed.libraryDir.trim()
        ? path.resolve(root, parsed.libraryDir.trim())
        : null;
    return {
      libraryDir,
      source: libraryDir ? "local/library.json" : "local/library.json (empty)",
    };
  } catch {
    return { libraryDir: null, source: "local/library.json (unreadable; ignored like the app)" };
  }
}

function resolveDatabaseTarget(dotenv) {
  const library = readLibraryDir(dotenv);
  const databaseUrlEnv = envValue("DATABASE_URL", dotenv);
  let url;
  let winner;
  if (library.libraryDir) {
    url = `file:${slashPath(path.join(library.libraryDir, "storyloom.db"))}`;
    winner = library.source;
  } else if (databaseUrlEnv.value) {
    url = databaseUrlEnv.value;
    winner = `DATABASE_URL (${databaseUrlEnv.source})`;
  } else {
    url = DEFAULT_DATABASE_URL;
    winner = "default prisma/dev.db fallback";
  }
  const file = fileUrlToPath(url);
  return { library, databaseUrlEnv, url, winner, file };
}

function isProtectedAuthorPath(file, protection) {
  if (!protection?.authorDatabase) return false;
  return comparablePath(canonicalize(file)) === comparablePath(protection.authorDatabase);
}

function describeExistence(file, protection) {
  if (isProtectedAuthorPath(file, protection)) {
    return "not inspected; path is the protected primary-checkout database";
  }
  return existsSync(file) ? "yes" : "no";
}

function findBetterSqlite3Dirs() {
  const found = [];
  const seen = new Set();
  const appDir = path.join(root, "node_modules", "better-sqlite3");
  const pnpmDir = path.join(root, "node_modules", ".pnpm");
  const queue = [];
  if (existsSync(appDir)) queue.push(appDir);
  if (existsSync(pnpmDir)) {
    for (const entry of readdirSync(pnpmDir, { withFileTypes: true })) {
      if (entry.isDirectory() && entry.name.startsWith("better-sqlite3@")) {
        queue.push(path.join(pnpmDir, entry.name, "node_modules", "better-sqlite3"));
      }
    }
  }
  for (const dir of queue) {
    const pkgFile = path.join(dir, "package.json");
    if (!existsSync(pkgFile)) continue;
    let version;
    try {
      version = readJson(pkgFile).version;
    } catch {
      continue;
    }
    const key = `${comparablePath(canonicalize(dir))}@${version}`;
    if (seen.has(key)) continue;
    seen.add(key);
    found.push({ dir, version });
  }
  return found;
}

function nativeCandidates(pkgDir, version) {
  const candidates = [];
  if (String(version).startsWith("13.")) {
    candidates.push(path.join(pkgDir, "prebuilds", `${process.platform}-${process.arch}.node`));
  }
  candidates.push(path.join(pkgDir, "build", "Release", "better_sqlite3.node"));
  candidates.push(path.join(pkgDir, "build", "Debug", "better_sqlite3.node"));
  candidates.push(path.join(pkgDir, "lib", "binding", `node-v${process.versions.modules}-${process.platform}-${process.arch}`, "better_sqlite3.node"));
  return candidates;
}

function firstExisting(files) {
  return files.find((file) => existsSync(file)) || null;
}

function loadSqlite(modulePath) {
  const snippet = `
    const Database = require(${JSON.stringify(modulePath)});
    const db = new Database(":memory:");
    const row = db.prepare("select 1 as n").get();
    db.close();
    if (!row || row.n !== 1) {
      console.error("unexpected query result");
      process.exit(2);
    }
    console.log(JSON.stringify({ row }));
  `;
  const result = run(process.execPath, ["-e", snippet]);
  if (result.status !== 0) {
    return {
      ok: false,
      error: (result.stderr || result.stdout || `exit ${result.status}`).trim(),
    };
  }
  try {
    return { ok: true, ...JSON.parse(result.stdout.trim().split(/\r?\n/).pop()) };
  } catch {
    return { ok: true, raw: result.stdout.trim() };
  }
}

function resolveProtectedPrimary() {
  const details = [];
  const commonDirRaw =
    gitOutput(["rev-parse", "--path-format=absolute", "--git-common-dir"]) ||
    gitOutput(["rev-parse", "--git-common-dir"]);
  if (!commonDirRaw) {
    return { ok: false, error: "git --git-common-dir could not be resolved.", details };
  }
  const commonDir = canonicalize(path.resolve(root, commonDirRaw));
  details.push(`git common dir: ${slashPath(commonDir)}`);
  if (comparablePath(path.basename(commonDir)) !== ".git") {
    return {
      ok: false,
      error: "Protected primary checkout could not be validated: git common dir is not a .git directory.",
      details,
    };
  }

  const primaryRoot = canonicalize(path.dirname(commonDir));
  details.push(`protected primary checkout: ${slashPath(primaryRoot)}`);

  let gitStat;
  try {
    gitStat = lstatSync(path.join(primaryRoot, ".git"));
  } catch {
    return { ok: false, error: "Protected primary checkout .git is missing.", details };
  }
  if (!gitStat.isDirectory()) {
    return {
      ok: false,
      error: "Protected primary checkout .git is not a directory.",
      details,
    };
  }

  const primaryTop = gitOutput(["rev-parse", "--show-toplevel"], primaryRoot);
  const primaryGitDir =
    gitOutput(["rev-parse", "--path-format=absolute", "--git-dir"], primaryRoot) ||
    gitOutput(["rev-parse", "--git-dir"], primaryRoot);
  if (!primaryTop || !primaryGitDir) {
    return { ok: false, error: "Protected primary checkout git identity could not be read.", details };
  }
  if (!samePath(primaryTop, primaryRoot)) {
    return {
      ok: false,
      error: "Protected primary checkout toplevel does not match the git common-dir parent.",
      details: [...details, `primary toplevel: ${slashPath(canonicalize(primaryTop))}`],
    };
  }
  if (!samePath(path.resolve(primaryRoot, primaryGitDir), commonDir)) {
    return {
      ok: false,
      error: "Protected primary checkout git dir does not match this worktree's git common dir.",
      details,
    };
  }

  const packageFile = path.join(primaryRoot, "package.json");
  if (!existsSync(packageFile)) {
    return { ok: false, error: "Protected primary checkout package.json is missing.", details };
  }
  try {
    const pkg = readJson(packageFile);
    if (pkg.name !== "story-loom") {
      return {
        ok: false,
        error: "Protected primary checkout package.json name is not story-loom.",
        details: [...details, `name: ${pkg.name}`],
      };
    }
  } catch (error) {
    return { ok: false, error: `Protected primary checkout package.json could not be read: ${error.message}`, details };
  }

  const porcelain = gitOutput(["worktree", "list", "--porcelain"]);
  const listedPrimary = porcelain
    ?.split(/\r?\n/)
    .find((line) => line.startsWith("worktree "))
    ?.slice("worktree ".length);
  if (!listedPrimary || !samePath(listedPrimary, primaryRoot)) {
    return {
      ok: false,
      error: "Protected primary checkout is not the first git worktree.",
      details: [...details, `listed primary: ${listedPrimary || "(missing)"}`],
    };
  }

  const prismaDir = path.join(primaryRoot, "prisma");
  const authorDatabase = existsSync(prismaDir)
    ? path.join(canonicalize(prismaDir), "dev.db")
    : path.join(primaryRoot, "prisma", "dev.db");
  details.push(`protected author database path: ${slashPath(authorDatabase)}`);
  details.push("The preflight resolves this path from the validated primary checkout and does not open the file.");
  return { ok: true, primaryRoot, commonDir, authorDatabase, details };
}

function inspectCheckout() {
  const packageFile = path.join(root, "package.json");
  if (!existsSync(packageFile)) {
    fail("checkout", "This directory is not a Story Loom checkout.", [
      `cwd: ${slashPath(canonicalize(root))}`,
      "Prerequisite: run the preflight from the worktree root.",
    ]);
    return null;
  }
  let pkg;
  try {
    pkg = readJson(packageFile);
  } catch (error) {
    fail("checkout", "package.json could not be read.", [String(error.message)]);
    return null;
  }
  if (pkg.name !== "story-loom") {
    fail("checkout", "package.json name is not story-loom.", [`name: ${pkg.name}`]);
    return null;
  }

  const toplevel = gitOutput(["rev-parse", "--show-toplevel"]);
  const gitDir =
    gitOutput(["rev-parse", "--path-format=absolute", "--git-dir"]) ||
    gitOutput(["rev-parse", "--git-dir"]);
  const commonDir =
    gitOutput(["rev-parse", "--path-format=absolute", "--git-common-dir"]) ||
    gitOutput(["rev-parse", "--git-common-dir"]);
  const head = gitOutput(["rev-parse", "HEAD"]);
  const branch = gitOutput(["branch", "--show-current"]);

  if (!toplevel || !gitDir || !commonDir || !head) {
    fail("checkout", "Git checkout identity could not be established.", [
      "Isolation cannot be proven without git worktree metadata.",
    ]);
    return { pkg, isolated: null, protection: null, head, branch };
  }

  const gitDirAbs = canonicalize(path.resolve(root, gitDir));
  const commonDirAbs = canonicalize(path.resolve(root, commonDir));
  const isolated = comparablePath(gitDirAbs) !== comparablePath(commonDirAbs);
  const protection = resolveProtectedPrimary();

  if (!protection.ok) {
    fail("protected-primary", "Protected primary checkout could not be validated.", [
      protection.error,
      ...protection.details,
      "Isolation cannot be established.",
    ]);
  } else {
    pass("protected-primary", "Protected primary checkout resolved and validated.", protection.details);
  }

  pass("checkout", isolated ? "Isolated git worktree detected." : "Primary checkout detected.", [
    `root: ${slashPath(canonicalize(toplevel))}`,
    `branch: ${branch || "(detached)"}`,
    `HEAD: ${head}`,
    protection.ok ? `primary: ${slashPath(protection.primaryRoot)}` : "primary: unresolved",
  ]);
  return {
    pkg,
    isolated,
    protection: protection.ok ? protection : null,
    head,
    branch,
    toplevel,
  };
}

function checkTools() {
  const nodeVersion = process.version;
  const nodeMajor = parseMajor(nodeVersion);
  if (nodeMajor === null || nodeMajor < REQUIRED_NODE_MAJOR) {
    fail("node", `Node ${nodeVersion} does not satisfy the repository requirement Node ${REQUIRED_NODE_MAJOR}+.`, [
      "Prerequisite: install Node 24 or newer. This preflight does not install Node.",
    ]);
  } else {
    pass("node", `Node ${nodeVersion} satisfies Node ${REQUIRED_NODE_MAJOR}+.`);
  }

  const pnpm = runShell("pnpm -v");
  if (pnpm.status !== 0) {
    fail("pnpm", "pnpm is not available.", [
      (pnpm.stderr || pnpm.stdout || "pnpm -v failed").trim(),
      "Prerequisite: install pnpm 10 or newer. This preflight does not install pnpm.",
    ]);
    return;
  }
  const pnpmVersion = (pnpm.stdout || "").trim();
  const pnpmMajor = parseMajor(pnpmVersion);
  if (pnpmMajor === null || pnpmMajor < REQUIRED_PNPM_MAJOR) {
    fail("pnpm", `pnpm ${pnpmVersion} does not satisfy the repository requirement pnpm ${REQUIRED_PNPM_MAJOR}+.`);
  } else {
    pass("pnpm", `pnpm ${pnpmVersion} satisfies pnpm ${REQUIRED_PNPM_MAJOR}+.`);
  }
}

function checkLockfile() {
  const lockfile = path.join(root, "pnpm-lock.yaml");
  if (!existsSync(lockfile)) {
    fail("lockfile", "pnpm-lock.yaml is missing.", [
      "Prerequisite: restore the committed lockfile. This preflight does not rewrite it.",
    ]);
    return;
  }
  const workingHash = sha256File(lockfile);
  const headBlob = run("git", ["show", "HEAD:pnpm-lock.yaml"]);
  if (headBlob.status !== 0) {
    fail("lockfile", "Could not read the expected lockfile from HEAD.", [
      (headBlob.stderr || "").trim(),
      `working SHA-256: ${workingHash}`,
    ]);
    return;
  }
  const expectedHash = sha256Buffer(Buffer.from(headBlob.stdout, "utf8"));
  const diff = run("git", ["diff", "--exit-code", "HEAD", "--", "pnpm-lock.yaml"]);
  const details = [
    `working SHA-256: ${workingHash}`,
    `HEAD blob SHA-256: ${expectedHash}`,
  ];
  if (diff.status !== 0) {
    fail("lockfile", "Working tree lockfile does not match the lockfile committed at HEAD.", details);
    return;
  }
  pass("lockfile", "Lockfile matches the expected lockfile committed at HEAD.", details);
}

function checkNativeModules() {
  const nodeModules = path.join(root, "node_modules");
  if (!existsSync(nodeModules)) {
    fail("sqlite-app", "App better-sqlite3 is unavailable because node_modules is missing.", [
      "Prerequisite: follow docs/development/ISOLATED-WORKTREE.md.",
      "This preflight does not run pnpm install or rebuild native modules.",
    ]);
    fail("sqlite-adapter", "Prisma adapter better-sqlite3 is unavailable because node_modules is missing.", [
      "Prerequisite: copy the verified v12 better_sqlite3.node binary after an --ignore-scripts install.",
    ]);
    return;
  }

  const packages = findBetterSqlite3Dirs();
  const appPkg =
    packages.find((item) => existsSync(path.join(root, "node_modules", "better-sqlite3", "package.json")) && samePath(item.dir, path.join(root, "node_modules", "better-sqlite3"))) ||
    packages.find((item) => String(item.version).startsWith(APP_SQLITE_VERSION_PREFIX));
  const adapterPkg = packages.find((item) => item.version === ADAPTER_SQLITE_VERSION);

  if (!appPkg) {
    fail("sqlite-app", "App better-sqlite3 package was not found.", [
      `Looked for ${APP_SQLITE_PACKAGE} ${APP_SQLITE_VERSION_PREFIX}x under node_modules.`,
    ]);
  } else {
    const binary = firstExisting(nativeCandidates(appPkg.dir, appPkg.version));
    if (!binary) {
      fail("sqlite-app", `App better-sqlite3@${appPkg.version} native binary is missing.`, [
        `package: ${slashPath(canonicalize(appPkg.dir))}`,
        "This preflight does not rebuild native modules.",
      ]);
    } else {
      const loaded = loadSqlite(APP_SQLITE_PACKAGE);
      if (!loaded.ok) {
        fail("sqlite-app", `App better-sqlite3@${appPkg.version} binary is present but did not load.`, [
          `binary: ${slashPath(canonicalize(binary))}`,
          loaded.error,
        ]);
      } else {
        pass("sqlite-app", `App better-sqlite3@${appPkg.version} loaded in memory.`, [
          `binary: ${slashPath(canonicalize(binary))}`,
          `query: ${JSON.stringify(loaded.row || loaded.raw)}`,
        ]);
      }
    }
  }

  const adapterDir = path.join(
    root,
    "node_modules",
    ".pnpm",
    `better-sqlite3@${ADAPTER_SQLITE_VERSION}`,
    "node_modules",
    "better-sqlite3",
  );
  const adapter = adapterPkg || (existsSync(path.join(adapterDir, "package.json"))
    ? { dir: adapterDir, version: ADAPTER_SQLITE_VERSION }
    : null);

  if (!adapter) {
    fail("sqlite-adapter", `Prisma adapter better-sqlite3@${ADAPTER_SQLITE_VERSION} package was not found.`);
    return;
  }
  const adapterBinary = firstExisting(nativeCandidates(adapter.dir, adapter.version));
  if (!adapterBinary) {
    fail("sqlite-adapter", `Prisma adapter better-sqlite3@${adapter.version} native binary is missing.`, [
      `expected: ${slashPath(path.join(adapter.dir, "build", "Release", "better_sqlite3.node"))}`,
      "Copy the verified primary binary. Do not compile. This preflight does not copy or rebuild it.",
    ]);
    return;
  }
  const adapterLoaded = loadSqlite(adapter.dir);
  if (!adapterLoaded.ok) {
    fail("sqlite-adapter", `Prisma adapter better-sqlite3@${adapter.version} binary is present but did not load.`, [
      `binary: ${slashPath(canonicalize(adapterBinary))}`,
      adapterLoaded.error,
    ]);
    return;
  }
  pass("sqlite-adapter", `Prisma adapter better-sqlite3@${adapter.version} loaded in memory.`, [
    `binary: ${slashPath(canonicalize(adapterBinary))}`,
    `query: ${JSON.stringify(adapterLoaded.row || adapterLoaded.raw)}`,
  ]);
}

function checkPrismaClient() {
  const generated = path.join(root, "src", "generated", "prisma");
  if (!existsSync(generated)) {
    fail("prisma-client", "Generated Prisma client is missing.", [
      `expected directory: ${slashPath(path.join(root, "src", "generated", "prisma"))}`,
      "Prerequisite: prisma generate against a disposable DATABASE_URL under this worktree local/verify/.",
      "This preflight does not run prisma generate.",
    ]);
    return;
  }
  const marker = PRISMA_CLIENT_MARKERS.map((name) => path.join(generated, name)).find((file) => existsSync(file));
  if (!marker) {
    fail("prisma-client", "Generated Prisma client directory exists but no client entry file was found.", [
      `directory: ${slashPath(canonicalize(generated))}`,
      `looked for: ${PRISMA_CLIENT_MARKERS.join(", ")}`,
    ]);
    return;
  }
  pass("prisma-client", "Generated Prisma client is present.", [
    `entry: ${slashPath(canonicalize(marker))}`,
  ]);
}

function listUnexpectedDatabases(isolated) {
  const unexpected = [];
  const candidates = [
    path.join(root, "prisma", "dev.db"),
    path.join(root, "prisma", "dev.db-wal"),
    path.join(root, "prisma", "dev.db-shm"),
    path.join(root, "prisma", "dev.db-journal"),
    path.join(root, "storyloom.db"),
    path.join(root, "dev.db"),
  ];
  const prismaDir = path.join(root, "prisma");
  if (existsSync(prismaDir)) {
    for (const entry of readdirSync(prismaDir, { withFileTypes: true })) {
      if (!entry.isFile() && !entry.isSymbolicLink()) continue;
      if (/\.(db|sqlite|sqlite3)(-wal|-shm|-journal)?$/i.test(entry.name) || /\.db\./i.test(entry.name)) {
        candidates.push(path.join(prismaDir, entry.name));
      }
    }
  }
  const seen = new Set();
  for (const file of candidates) {
    const key = comparablePath(canonicalize(file));
    if (seen.has(key)) continue;
    seen.add(key);
    if (!existsSync(file)) continue;
    let kind = "file";
    try {
      const stat = lstatSync(file);
      if (stat.isSymbolicLink()) kind = "symlink";
    } catch {
      kind = "unreadable";
    }
    unexpected.push({ file, kind });
  }
  if (!isolated) {
    return unexpected.filter((item) => !samePath(item.file, path.join(root, "prisma", "dev.db")));
  }
  return unexpected;
}

function disposableRoot() {
  return path.join(root, ...DISPOSABLE_DIR_PARTS);
}

function isDisposableTarget(file) {
  return isInside(file, disposableRoot()) && !samePath(file, path.join(root, "prisma", "dev.db"));
}

function readLinkMetadata(file) {
  try {
    const stat = statSync(file);
    return {
      nlink: stat.nlink,
      ino: String(stat.ino),
      dev: String(stat.dev),
    };
  } catch (error) {
    if (error && error.code === "ENOENT") return null;
    throw error;
  }
}

function sameFileIdentity(a, b) {
  if (!a || !b) return false;
  if (a.ino === "0" || b.ino === "0") return false;
  return a.dev === b.dev && a.ino === b.ino;
}

function collectIsolationReasons(checkout, resolved, prismaCliFile, prismaCliError) {
  const reasons = [];
  const protection = checkout.protection;
  const target = resolved.file;

  if (!protection) {
    reasons.push("protected primary checkout could not be validated");
    return reasons;
  }

  let authorMeta = null;
  try {
    authorMeta = readLinkMetadata(protection.authorDatabase);
  } catch {
    reasons.push("protected primary-checkout database link metadata could not be inspected");
  }
  if (authorMeta && authorMeta.nlink > 1) {
    reasons.push(`protected primary-checkout database has hard links (nlink=${authorMeta.nlink})`);
  }

  const inspectCandidate = (file, label) => {
    if (!file) return;
    if (isProtectedAuthorPath(file, protection)) {
      reasons.push(`${label} equals the protected primary-checkout database ${slashPath(protection.authorDatabase)}`);
      return;
    }
    if (checkout.protection.primaryRoot && isInside(file, protection.primaryRoot) && !isInside(file, root)) {
      reasons.push(`${label} is inside the protected primary checkout: ${slashPath(canonicalize(file))}`);
    }
    if (checkout.isolated && !isInside(file, root)) {
      reasons.push(`${label} is outside this isolated worktree: ${slashPath(canonicalize(file))}`);
    }
    try {
      if (existsSync(file) && lstatSync(file).isSymbolicLink()) {
        reasons.push(`${label} is a symlink: ${slashPath(file)}`);
        const real = realpathNative(file);
        if (real && isProtectedAuthorPath(real, protection)) {
          reasons.push(`${label} resolves to the protected primary-checkout database`);
        }
      } else if (existsSync(file)) {
        const real = realpathNative(file);
        if (real && isProtectedAuthorPath(real, protection)) {
          reasons.push(`${label} realpath equals the protected primary-checkout database`);
        }
      }
      const candidateMeta = readLinkMetadata(file);
      if (candidateMeta && candidateMeta.nlink > 1) {
        reasons.push(`${label} has hard links (nlink=${candidateMeta.nlink})`);
      }
      if (sameFileIdentity(candidateMeta, authorMeta)) {
        reasons.push(`${label} is a hard link to the protected primary-checkout database`);
      }
    } catch {
      reasons.push(`${label} could not be inspected: ${slashPath(file)}`);
    }
  };

  inspectCandidate(target, "resolved target");
  if (prismaCliError) {
    reasons.push(`Prisma CLI DATABASE_URL could not be resolved: ${prismaCliError}`);
  } else if (prismaCliFile) {
    inspectCandidate(prismaCliFile, "Prisma CLI DATABASE_URL");
  }
  if (resolved.library.libraryDir) {
    if (checkout.isolated && !isInside(resolved.library.libraryDir, root)) {
      reasons.push(`library folder is outside this isolated worktree: ${slashPath(canonicalize(resolved.library.libraryDir))}`);
    }
    if (isInside(resolved.library.libraryDir, protection.primaryRoot) && !isInside(resolved.library.libraryDir, root)) {
      reasons.push(`library folder is inside the protected primary checkout: ${slashPath(canonicalize(resolved.library.libraryDir))}`);
    }
  }
  if (checkout.isolated) {
    const worktreeDefault = path.join(root, "prisma", "dev.db");
    if (samePath(target, worktreeDefault) && existsSync(worktreeDefault)) {
      reasons.push("isolated worktree default prisma/dev.db exists");
    }
  }
  return [...new Set(reasons)];
}

function checkDatabaseIsolation(checkout, mode) {
  const dotenv = loadDotEnv(path.join(root, ".env"));
  let resolved;
  try {
    resolved = resolveDatabaseTarget(dotenv);
  } catch (error) {
    fail("db-precedence", "Database environment-variable precedence could not be resolved.", [
      String(error.message),
      "Isolation cannot be established.",
    ]);
    fail("db-target", "Effective database target is unknown.");
    fail("db-isolation", "Protection against the author database failed because the target could not be resolved.");
    if (mode === "verify") {
      fail("verification-readiness", "Verification readiness failed closed because the database target could not be resolved.");
    }
    return;
  }

  let prismaCliFile = null;
  let prismaCliError = null;
  if (resolved.databaseUrlEnv.value) {
    try {
      prismaCliFile = fileUrlToPath(resolved.databaseUrlEnv.value);
    } catch (error) {
      prismaCliError = String(error.message);
    }
  }
  const prismaCliUrl = resolved.databaseUrlEnv.value || "(unset; Prisma CLI requires DATABASE_URL)";
  pass("db-precedence", "Database environment-variable precedence resolved.", [
    `WORDLY_LIBRARY_DIR / library settings: ${resolved.library.libraryDir ? `${slashPath(canonicalize(resolved.library.libraryDir))} via ${resolved.library.source}` : resolved.library.source}`,
    `DATABASE_URL: ${resolved.databaseUrlEnv.value ? `${resolved.databaseUrlEnv.value} (${resolved.databaseUrlEnv.source})` : "unset"}`,
    `winner: ${resolved.winner}`,
    "library settings win over DATABASE_URL; otherwise DATABASE_URL; otherwise file:./prisma/dev.db",
    `Prisma CLI DATABASE_URL: ${prismaCliUrl}`,
    prismaCliFile ? `Prisma CLI file: ${slashPath(canonicalize(prismaCliFile))}` : "Prisma CLI file: unresolved",
  ]);

  const target = resolved.file;
  info("db-target", `Effective resolved database target is ${slashPath(canonicalize(target))}.`, [
    `resolved URL: ${resolved.url}`,
    `resolved file: ${slashPath(canonicalize(target))}`,
    `exists: ${describeExistence(target, checkout.protection)}`,
  ]);

  if (checkout.isolated === null || !checkout.protection) {
    fail("unexpected-db", "Unexpected worktree databases could not be judged because checkout identity is unknown.");
    fail("db-isolation", "Database isolation cannot be established.");
    if (mode === "verify") {
      fail("verification-readiness", "Verification readiness failed closed because isolation could not be established.");
    }
    return { resolved, prismaCliFile, prismaCliError };
  }

  const unexpected = listUnexpectedDatabases(checkout.isolated);
  if (checkout.isolated && unexpected.length > 0) {
    fail("unexpected-db", "Unexpected database files are present in this isolated worktree.", [
      ...unexpected.map((item) => `${item.kind}: ${slashPath(canonicalize(item.file))}`),
      "Isolated worktrees must not contain prisma/dev.db or other author database files.",
    ]);
  } else if (!checkout.isolated && unexpected.length > 0) {
    fail("unexpected-db", "Unexpected extra database files are present beside the primary prisma/dev.db.", unexpected.map((item) => `${item.kind}: ${slashPath(canonicalize(item.file))}`));
  } else {
    pass(
      "unexpected-db",
      checkout.isolated
        ? "No unexpected worktree author databases are present."
        : "Primary checkout has no unexpected extra database files beside prisma/dev.db.",
    );
  }

  const reasons = collectIsolationReasons(checkout, resolved, prismaCliFile, prismaCliError);
  if (reasons.length > 0) {
    fail("db-isolation", "Database isolation cannot be established.", [
      ...reasons,
      `protected author database: ${slashPath(checkout.protection.authorDatabase)}`,
      "The preflight did not open that file.",
    ]);
  } else if (checkout.isolated) {
    pass("db-isolation", "Resolved database target is isolated from the protected primary-checkout database.", [
      `protected author database: ${slashPath(checkout.protection.authorDatabase)}`,
      `resolved file: ${slashPath(canonicalize(target))}`,
    ]);
  } else {
    info("db-isolation", "Primary checkout resolved target was reported; isolated-worktree refusal applies in linked worktrees.", [
      `resolved file: ${slashPath(canonicalize(target))}`,
      `protected author database: ${slashPath(checkout.protection.authorDatabase)}`,
    ]);
  }

  return { resolved, prismaCliFile, prismaCliError, isolationFailed: reasons.length > 0 };
}

function checkVerificationReadiness(checkout, isolation) {
  const reasons = [];
  if (!checkout?.isolated) {
    reasons.push("verification readiness requires an isolated git worktree");
  }
  if (!checkout?.protection) {
    reasons.push("protected primary checkout could not be validated");
  }
  if (!isolation?.resolved) {
    reasons.push("database target could not be resolved");
  } else {
    const { resolved, prismaCliFile, prismaCliError } = isolation;
    if (!resolved.databaseUrlEnv.value) {
      reasons.push("DATABASE_URL is unset; verification readiness requires an explicit disposable DATABASE_URL");
    }
    if (resolved.winner === "default prisma/dev.db fallback") {
      reasons.push("default prisma/dev.db fallback is not a verified disposable target");
    }
    if (prismaCliError) {
      reasons.push(`Prisma CLI DATABASE_URL could not be resolved: ${prismaCliError}`);
    }
    if (!prismaCliFile) {
      reasons.push("Prisma CLI DATABASE_URL is unset");
    } else if (!isDisposableTarget(prismaCliFile)) {
      reasons.push(`Prisma CLI DATABASE_URL is not under this worktree local/verify/: ${slashPath(canonicalize(prismaCliFile))}`);
    }
    if (!isDisposableTarget(resolved.file)) {
      reasons.push(`effective app database target is not under this worktree local/verify/: ${slashPath(canonicalize(resolved.file))}`);
    }
    if (resolved.library.libraryDir && !isDisposableTarget(path.join(resolved.library.libraryDir, "storyloom.db"))) {
      reasons.push(`library database is not under this worktree local/verify/: ${slashPath(canonicalize(resolved.library.libraryDir))}`);
    }
    if (checkout.protection && isProtectedAuthorPath(resolved.file, checkout.protection)) {
      reasons.push("effective app database target is the protected primary-checkout database");
    }
    if (checkout.protection && prismaCliFile && isProtectedAuthorPath(prismaCliFile, checkout.protection)) {
      reasons.push("Prisma CLI DATABASE_URL is the protected primary-checkout database");
    }
  }
  if (isolation?.isolationFailed) {
    reasons.push("database isolation checks failed");
  }
  if (results.some((result) => result.status === "FAIL" && result.id !== "verification-readiness")) {
    reasons.push("one or more inspection checks failed");
  }

  if (reasons.length > 0) {
    fail("verification-readiness", "Verification readiness failed closed.", [
      ...new Set(reasons),
      `required disposable directory: ${slashPath(disposableRoot())}`,
      "Set an explicit DATABASE_URL under that directory, unset library variables unless they also stay there, and re-run.",
    ]);
    return;
  }

  pass("verification-readiness", "Explicit disposable database target is configured and isolated.", [
    `DATABASE_URL: ${isolation.resolved.databaseUrlEnv.value}`,
    `app target: ${slashPath(canonicalize(isolation.resolved.file))}`,
    `Prisma CLI target: ${slashPath(canonicalize(isolation.prismaCliFile))}`,
    `protected author database: ${slashPath(checkout.protection.authorDatabase)}`,
  ]);
}

function printReport(mode) {
  console.log("Story Loom development preflight (read-only)");
  console.log(`mode: ${mode === "inspect" ? "environment inspection" : "verification readiness"}`);
  console.log(`cwd: ${slashPath(canonicalize(root))}`);
  console.log(`script: ${slashPath(path.join(scriptDir, "dev-preflight.mjs"))}`);
  console.log("");
  for (const result of results) {
    console.log(`${result.status.padEnd(4)}  ${result.id}: ${result.summary}`);
    for (const detail of result.details) console.log(`      ${detail}`);
  }
  const failed = results.filter((result) => result.status === "FAIL");
  console.log("");
  if (failed.length === 0) {
    console.log("Result: PASS");
    console.log("No install, rebuild, generate, migrate, seed, restore, or database write was performed.");
    return 0;
  }
  console.log(`Result: FAIL (${failed.length} required check${failed.length === 1 ? "" : "s"})`);
  console.log("Prerequisites above must be fixed by the documented procedure. This preflight does not repair them.");
  console.log("Database isolation or verification-readiness failures stop here so later commands cannot assume a safe target.");
  return 1;
}

function main() {
  const args = parseArgs(process.argv);
  if (args.mode === "help") {
    usage();
    return 0;
  }
  if (args.mode === "invalid") {
    console.error(args.error);
    return 1;
  }

  const checkout = inspectCheckout();
  checkTools();
  checkLockfile();
  checkNativeModules();
  checkPrismaClient();
  let isolation = null;
  if (checkout) isolation = checkDatabaseIsolation(checkout, args.mode);
  else {
    fail("db-isolation", "Database isolation cannot be established because this is not a recognized Story Loom checkout.");
  }
  if (args.mode === "verify") {
    checkVerificationReadiness(checkout, isolation);
  } else {
    info("verification-readiness", "Skipped in --inspect mode. Re-run without --inspect after configuring an explicit disposable DATABASE_URL.");
  }
  return printReport(args.mode);
}

process.exit(main());
