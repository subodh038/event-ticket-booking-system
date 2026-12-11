const fs = require('fs');

module.exports = async function globalTeardown() {
  const embeddedPg = globalThis.__EMBEDDED_PG__;
  const dbDir = globalThis.__EMBEDDED_PG_DIR__;

  if (embeddedPg) {
    await embeddedPg.stop();
  }
  if (dbDir && fs.existsSync(dbDir)) {
    try {
      fs.rmSync(dbDir, { recursive: true, force: true });
    } catch {
      // Ignore transient Windows file lock on temp Postgres directory
    }
  }
};
