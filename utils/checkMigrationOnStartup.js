import fs from 'node:fs/promises';
import path from 'node:path';

import getItemModelHash from '#utils/getItemModelHash';
import { readVersionFile, writeVersionFile } from '#utils/versionStore';

const ITEMS_DIR = path.join(process.cwd(), 'data', 'items');

async function hasAnyItems() {
  try {
    const entries = await fs.readdir(ITEMS_DIR, { withFileTypes: true });
    return entries.some((e) => e.isFile() && e.name.endsWith('.json'));
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}

export default async function checkMigrationOnStartup(log = console) {
  const currentHash = getItemModelHash();
  const version = await readVersionFile();

  if (!version.exists) {
    const anyItems = await hasAnyItems();

    if (!anyItems) {
      await writeVersionFile(currentHash);
      return;
    }

    await writeVersionFile(null);
    log.warn('Data schema changed. Run "npm run migrate" to update existing files.');
    return;
  }

  if (version.modelHash !== currentHash) {
    log.warn('Data schema changed. Run "npm run migrate" to update existing files.');
  }
}
