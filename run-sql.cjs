const fs = require("fs");
const { Client } = require("pg");
(async () => {
  const db = new Client({ connectionString: process.env.NEON_URL });
  await db.connect();
  for (const f of ["db/schema.sql", "db/auth_schema.sql", "db/seed.sql"]) {
    await db.query(fs.readFileSync(f, "utf8").replace(/^\uFEFF/, ""));
    console.log("OK:", f);
  }
  await db.end();
})().catch((e) => { console.error("ERROR:", e.message); process.exit(1); });
