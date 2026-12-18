import "dotenv/config";
import Module from "node:module";
import path from "node:path";
import { redirectConsoleToStderr } from "../src/mcp/stderrLog";

redirectConsoleToStderr();

// Exit before loading the SDK, database, or handlers. Under suite load those
// imports alone can exceed the disabled-child budget (recorded ~22s cold start).
const disabled = process.env.WORDLY_MCP_DISABLED?.trim().toLowerCase();
if (disabled === "1" || disabled === "true" || disabled === "yes") {
  process.stderr.write(
    "Story Loom MCP adapter is disabled (WORDLY_MCP_DISABLED). No protocol output was started.\n",
  );
  process.exit(1);
}

allowServerOnlyInThisProcess();

void import("../src/mcp/stdioMain")
  .then(({ main }) => main())
  .catch((error: unknown) => {
    process.stderr.write(`${startupFailure(error)}\n`);
    process.exit(1);
  });

type ResolveFilename = (
  this: unknown,
  request: string,
  parent: unknown,
  isMain: boolean,
  options: unknown,
) => string;

function allowServerOnlyInThisProcess(): void {
  const nodeModule = Module as unknown as { _resolveFilename: ResolveFilename };
  const original = nodeModule._resolveFilename;
  const stub = path.resolve(__dirname, "server-only-stub.cjs");
  nodeModule._resolveFilename = function (request, parent, isMain, options) {
    if (request === "server-only") return stub;
    return original.call(this, request, parent, isMain, options);
  };
}

const SECRET_ENV = /(?:KEY|TOKEN|SECRET|PASSWORD)/i;

function startupFailure(error: unknown): string {
  if (!(error instanceof Error)) {
    return "Story Loom MCP adapter failed to start: Error: The adapter failed before it could report a message.";
  }
  const code = diagnosticCode(error);
  const message = redactSecrets(error.message.trim() || "The adapter failed without an error message.");
  return `Story Loom MCP adapter failed to start: ${error.name}${code}: ${message}`;
}

function diagnosticCode(error: Error): string {
  const record = error as Error & { code?: unknown; errorCode?: unknown };
  const code = typeof record.code === "string" || typeof record.code === "number" ? String(record.code) : "";
  const errorCode = typeof record.errorCode === "string" ? record.errorCode : "";
  const parts = [code, errorCode].filter((part) => part.length > 0);
  return parts.length ? ` code=${parts.join("/")}` : "";
}

function redactSecrets(text: string): string {
  let out = text.replace(/sk-[A-Za-z0-9_-]{8,}/g, "[redacted]");
  for (const [key, value] of Object.entries(process.env)) {
    if (!value || value.length < 8 || !SECRET_ENV.test(key)) continue;
    out = out.split(value).join("[redacted]");
  }
  return out;
}
