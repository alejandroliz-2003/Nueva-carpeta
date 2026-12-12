const fs = require("node:fs");
const path = require("node:path");
const file = path.join(__dirname, "deska-panel", "resumen.json");
let previous;

function sync(db) {
  const stats = db
    .prepare(
      "SELECT COUNT(*) total, COUNT(score) reviewed, ROUND(AVG(score),1) average, COUNT(*) FILTER (WHERE score<7) low FROM submissions",
    )
    .get();
  const key = JSON.stringify(stats);
  if (previous === key && fs.existsSync(file)) return;
  fs.writeFileSync(file, JSON.stringify({ ...stats, updated: Date.now() }));
  previous = key;
}
module.exports = sync;
if (require.main === module) {
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync(process.env.DB_FILE || "aula.sqlite", {
    readOnly: true,
  });
  sync(db);
  db.close();
}
