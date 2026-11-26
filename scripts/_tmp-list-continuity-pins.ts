import path from "node:path";
import { getDb } from "../src/server/db";
import { databaseFilePath } from "../src/server/dbLocation";
import { listContinuityLedger } from "../src/server/services/continuityService";

async function main() {
  const file = path.resolve(databaseFilePath()).replace(/\\/g, "/").toLowerCase();
  if (file.includes("/prisma/dev.db")) throw new Error(`Refusing working db: ${file}`);
  console.log("db", file);
  const items = await listContinuityLedger(getDb(), "prj_story_time_ui", { includeSuppressed: true });
  const withPin = items.filter((i) => i.pinnedEvidence);
  console.log(
    JSON.stringify(
      withPin.map((i) => ({
        key: i.key,
        kind: i.kind,
        title: i.title,
        needsRecheck: i.needsRecheck,
        pin: i.pinnedEvidence,
      })),
      null,
      2,
    ),
  );
  console.log("total", items.length, "withPin", withPin.length);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
