import fs from 'node:fs/promises';
import path from 'node:path';

import itemModel from '#models/item.model';
import applyDefaults from '#utils/applyDefaults';
import atomicWriteJson from '#utils/atomicWriteJson';

const ITEMS_DIR = path.join(process.cwd(), 'data', 'items');

const initialItems = [{ id: 1, name: 'Ivan', grades: [5, 4, 5], course: 2 }];

function getItemFilePath(id) {
  return path.join(ITEMS_DIR, `${id}.json`);
}

async function seed() {
  await fs.mkdir(ITEMS_DIR, { recursive: true });

  for (const item of initialItems) {
    const seeded = applyDefaults(itemModel, item);

    if (!Number.isInteger(seeded.id) || seeded.id <= 0) {
      throw new Error(`Invalid item id: ${seeded.id}`);
    }

    await atomicWriteJson(getItemFilePath(seeded.id), seeded);
  }

  console.log(`Seeded ${initialItems.length} items into ${ITEMS_DIR}`);
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exitCode = 1;
});
