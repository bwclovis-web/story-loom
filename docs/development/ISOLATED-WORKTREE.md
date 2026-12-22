# Isolated worktree development environment

This guide is the version-controlled procedure for preparing an isolated Story
Loom git worktree on this Windows machine. It does not change dependency
versions, the lockfile, the SQLite driver, Prisma, production configuration, or
the author database.

Use it when a package must run beside the primary checkout without opening
the protected primary-checkout `prisma/dev.db` or restarting production on
port 2112.

The reusable read-only preflight is `scripts/dev-preflight.mjs`. Run it from the
worktree root.

Read-only environment inspection:

```bash
node scripts/dev-preflight.mjs --inspect
```

Verification readiness, which is also the default:

```bash
node scripts/dev-preflight.mjs
node scripts/dev-preflight.mjs --verify
```

The preflight inspects and reports. It does not install packages, rebuild native
modules, generate the Prisma client, migrate, seed, restore, or write a
database. Inspection reports the current environment. Verification readiness
fails closed unless an explicit disposable `DATABASE_URL` under this worktree
`local/verify/` is configured and isolated.

## Supported tools

- Node.js 24+ (verified `v24.14.1`)
- pnpm 10+ (verified `10.33.0`)
- Prisma `7.10.1`
- App dependency `better-sqlite3@13.0.3`
- Prisma adapter dependency `better-sqlite3@12.11.1`

`package.json` does not declare `engines` or `packageManager`. The repository
requirement is the README line: Node 24+ and pnpm 10+.

The verified lockfile SHA-256 for the 2026-12-20 procedure is
`81783b5fcbc2018f6012066716561d07a76cee18248f5791fbda62c403d06661`.
The preflight treats the lockfile committed at this checkout's `HEAD` as the
expected lockfile, so a later authorized lockfile change still has a defined
identity check.

## Why the default install fails here

`pnpm install --frozen-lockfile` unpacks packages, then `better-sqlite3` runs
`prebuild-install || node-gyp rebuild`. On this machine node-gyp cannot use
Visual Studio Build Tools 18, so the install exits 1.

Do not change package versions, the lockfile, or the SQLite driver to work
around that. Keep the locked packages and restore the already-built native
binary as described below.

The app resolves `better-sqlite3@13.0.3`, which loads
`prebuilds/win32-x64.node`. Prisma uses `better-sqlite3@12.11.1`, which loads
`build/Release/better_sqlite3.node` through `bindings`. The v13 prebuild is
usually present after an `--ignore-scripts` install. The v12 adapter binary is
the file that the failed native rebuild leaves missing.

## Database target rules

The app and `pnpm db:info` resolve the SQLite file in this order
(`src/server/dbLocation.ts`, `src/server/libraryLocation.ts`):

1. `WORDLY_LIBRARY_DIR`, if set, uses `<library>/storyloom.db`.
2. Otherwise `local/library.json` `libraryDir`, if set, uses the same
   `storyloom.db` path.
3. Otherwise `DATABASE_URL`.
4. Otherwise the default `file:./prisma/dev.db`, resolved against the current
   working directory.

A library folder therefore wins over `DATABASE_URL`. An inherited
`WORDLY_LIBRARY_DIR` can send commands at the wrong file even when
`DATABASE_URL` looks isolated.

Prisma CLI configuration reads `DATABASE_URL` from the environment
(`prisma.config.ts`). Library settings do not redirect Prisma CLI. Isolated
generate and inspect steps must still set a disposable `DATABASE_URL` and must
unset library variables. The preflight fails if either the app target or a set
Prisma CLI `DATABASE_URL` points at the author database.

The preflight resolves the protected primary checkout from git: the validated
`--git-common-dir` parent, whose `.git` is a directory, whose toplevel and
package name match, and which is the first `git worktree list` entry. The
authoritative author database is `<protected-primary>/prisma/dev.db`. Isolated
worktrees must not open, copy, migrate, seed, restore, or write that file.
They must also not keep `prisma/dev.db` inside the worktree.

Path comparison canonicalizes relative paths, slash direction, Windows case,
and existing filesystem aliases. Isolation also fails when a resolved target
or the protected primary-checkout database has hard links (`nlink` greater
than 1), or when a disposable path is a hard link to that protected database.
SQLite database files themselves are not opened or have their contents read
during that comparison. Link metadata may be stat'ed.

## Reusable procedure

Run these steps inside the isolated worktree only. Do not run them in the
primary checkout. Do not run `pnpm db:setup`, `pnpm db:deploy`, `pnpm db:reset`,
`prisma migrate`, seed, or restore against `prisma/dev.db`.

1. Confirm the worktree, then run environment inspection. A missing
   `node_modules` is expected on a fresh worktree; later checks will fail
   until the remaining steps are done. Do not treat inspection as verification
   readiness.

```bash
git rev-parse --show-toplevel
git branch --show-current
git rev-parse HEAD
node scripts/dev-preflight.mjs --inspect
```

2. Confirm tools:

```bash
node -v   # must be v24.x
pnpm -v   # must be 10.x
test -f pnpm-lock.yaml
```

3. Install locked packages without native rebuilds:

```bash
pnpm install --frozen-lockfile --ignore-scripts
```

4. Restore the Prisma adapter native binary. Copy the matching primary binary;
   do not compile:

```bash
mkdir -p "node_modules/.pnpm/better-sqlite3@12.11.1/node_modules/better-sqlite3/build/Release"
cp "/c/repos/WordlyEditor/node_modules/.pnpm/better-sqlite3@12.11.1/node_modules/better-sqlite3/build/Release/better_sqlite3.node" \
  "node_modules/.pnpm/better-sqlite3@12.11.1/node_modules/better-sqlite3/build/Release/better_sqlite3.node"
```

Verified SHA-256 of that binary:

`e75b8c024a85179d8e0e51203a8b8867916e9a51327ce3953db5f8483cc9a91e`

5. Confirm both SQLite packages load:

```bash
node -e "const Database=require('better-sqlite3'); const db=new Database(':memory:'); console.log(require('better-sqlite3/package.json').version, db.prepare('select 1 as n').get());"
node -e "const Database=require('./node_modules/.pnpm/better-sqlite3@12.11.1/node_modules/better-sqlite3'); const db=new Database(':memory:'); console.log('12.11.1', db.prepare('select 1 as n').get());"
```

6. Generate the Prisma client. `--ignore-scripts` skips `postinstall`
   (`prisma generate`). Use a disposable `DATABASE_URL` under this worktree
   `local/verify/`. Confirm `prisma/dev.db` is absent. `pnpm db:info` currently
   imports modules that load `@/generated/prisma/client`, so generate first on
   a fresh worktree, then confirm `pnpm db:info` resolves under this worktree,
   never the author database. The preflight can report the resolved target
   before the client exists.

```bash
unset WORDLY_LIBRARY_DIR WORDLY_BACKUP_MIRROR_DIR
export WORDLY_OPENAI_API_KEY=""
export OPENAI_API_KEY=""
export DATABASE_URL="file:C:/repos/WordlyEditor/local/<worktree>/local/verify/env-generate.db"
test ! -f prisma/dev.db
pnpm exec prisma generate
pnpm db:info
```

7. Re-run verification readiness with the disposable `DATABASE_URL` still set
   and library variables unset. It must pass, including isolation:

```bash
node scripts/dev-preflight.mjs --verify
```

   Default `node scripts/dev-preflight.mjs` is the same readiness mode. The
   default `prisma/dev.db` fallback is not a verified disposable target.

8. Keep later commands isolated:

- Unset `WORDLY_LIBRARY_DIR` unless the library folder itself is a disposable
  path under this worktree.
- Keep `WORDLY_BACKUP_MIRROR_DIR` empty.
- Keep provider keys empty.
- `createTestDb()` writes a temp SQLite file and applies migrations. That is
  the test database.
- Do not skip database-dependent tests.
- Run targeted tests only unless a later authorization covers the full suite,
  typecheck, production build, or recovery verification.

## Preflight checks

The preflight reports each item as `PASS`, `FAIL`, or `INFO`.

Environment inspection (`--inspect`) covers:

1. Repository-required Node and pnpm versions.
2. Lockfile identity against the lockfile committed at `HEAD`.
3. Required SQLite native binary availability and in-memory loadability for
   app `better-sqlite3` and Prisma adapter `better-sqlite3`.
4. Generated Prisma client availability under `src/generated/prisma`.
5. Database environment-variable precedence, including library settings
   winning over `DATABASE_URL`, and the default `prisma/dev.db` fallback.
6. Absence of unexpected worktree author databases, especially
   `prisma/dev.db` inside an isolated worktree.
7. Effective resolved database target.
8. Validated protected-primary-checkout resolution and protection against
   targeting that checkout's `prisma/dev.db`, including a Prisma CLI
   `DATABASE_URL` that still names that file after library settings win for
   the app, symlink aliases, and hard links (`nlink` greater than 1).
9. Prerequisite and failure reporting, with a non-zero exit when isolation
   cannot be established.

Verification readiness (default or `--verify`) repeats inspection and then
fails closed unless all of these are true:

- this checkout is an isolated git worktree
- the protected primary checkout was validated
- `DATABASE_URL` is explicitly set
- the app target and Prisma CLI target both resolve under this worktree
  `local/verify/`
- neither target is the default worktree `prisma/dev.db` fallback
- isolation from the protected primary-checkout database holds after path
  canonicalization, including hard-link (`nlink`) checks

`--help` prints usage. The script never repairs a failed check.

## What this procedure does not authorize

This guide does not authorize a commit, push, deploy, production restart,
schema change, authoritative database write, or a full verification suite.
Package work still follows `docs/development/CURRENT-INCREMENT.md`,
`PROJECT_RULES.md`, and the applicable authorization record.
