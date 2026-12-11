const fs = require('fs');

module.exports = async function globalTeardown() {
  const embeddedPg = globalThis.__EMBEDDED_PG__;
  const dbDir = globalThis.__EMBEDDED_PG_DIR__;

  if (embeddedPg) {
    await embeddedPg.stop();
  }
  if (dbDir && fs.existsSync(dbDir)) {
    fs.rmSync(dbDir, { recursive: true, force: true });
  }
};
