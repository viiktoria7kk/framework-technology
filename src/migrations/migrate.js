import fs from 'node:fs/promises';
import path from 'node:path';

import itemModel from '#models/item.model';
import applyDefaults from '#utils/applyDefaults';
import atomicWriteJson from '#utils/atomicWriteJson';
import getItemModelHash from '#utils/getItemModelHash';
import { readVersionFile, writeVersionFile } from '#utils/versionStore';

const ITEMS_DIR = path.join(process.cwd(), 'data', 'items');

function isDataFileName(name) {
  return name.endsWith('.json') && !name.endsWith('.tmp.json') && !name.endsWith('.bak.json');
}

async function listItemFiles() {
  try {
    const entries = await fs.readdir(ITEMS_DIR, { withFileTypes: true });
    return entries
      .filter((e) => e.isFile())
      .map((e) => e.name)
      .filter(isDataFileName);
  } catch (error) {
    if (error?.code === 'ENOENT') return [];
    throw error;
  }
}

async function migrateFile(fileName) {
  const filePath = path.join(ITEMS_DIR, fileName);
  const raw = await fs.readFile(filePath, 'utf8');
  const parsed = JSON.parse(raw);

  const migrated = applyDefaults(itemModel, parsed);
  if (parsed?.id !== undefined) migrated.id = parsed.id;

  await atomicWriteJson(filePath, migrated);
}

async function migrate() {
  const currentHash = getItemModelHash();
  const version = await readVersionFile();

  if (!version.exists) {
    await writeVersionFile(null);
  }

  if (version.modelHash === currentHash) {
    console.log('No migration needed.');
    return;
  }

  const files = await listItemFiles();
  let migratedCount = 0;

  for (const fileName of files) {
    await migrateFile(fileName);
    migratedCount += 1;
  }

  await writeVersionFile(currentHash);

  console.log(
    `Migrated ${migratedCount} item files. Updated data/version.json with modelHash=${currentHash}.`
  );
}

migrate().catch((error) => {
  console.error('Migration failed:', error);
  process.exitCode = 1;
});
