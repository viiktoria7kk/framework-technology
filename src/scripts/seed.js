import dotenv from 'dotenv';
import mongoose from 'mongoose';

import itemModel from '#models/item.model';
import applyDefaults from '#utils/applyDefaults';
import createItemModel from '../../db/models/item.model.js';

dotenv.config();

const MONGO_URL = process.env.MONGO_URL;
const MONGO_DB_NAME = process.env.MONGO_DB_NAME;
const forceSeed = process.argv.includes('--force');

if (!MONGO_URL || !MONGO_DB_NAME) {
  console.error('MONGO_URL and MONGO_DB_NAME must be set in .env');
  process.exit(1);
}

const initialItems = [{ id: 1, name: 'Ivan', grades: [5, 4, 5], course: 2 }];

function normalizeItem(item) {
  const normalized = applyDefaults(itemModel, item);
  return {
    _id: Number(normalized.id),
    name: normalized.name,
    course: normalized.course,
    grades: normalized.grades,
    dueDate: normalized.dueDate ?? '',
    image: normalized.image ?? null,
  };
}

async function seed() {
  await mongoose.connect(MONGO_URL, { dbName: MONGO_DB_NAME, autoIndex: false });
  const Item = createItemModel(mongoose);

  if (forceSeed) {
    await Item.deleteMany({});
    console.log('Seed forced: existing items removed.');
  }

  const existingCount = await Item.countDocuments();
  if (!forceSeed && existingCount > 0) {
    console.log('Database not empty, seed skipped. Use --force to reseed.');
    await mongoose.disconnect();
    return;
  }

  const documents = initialItems.map(normalizeItem);
  await Item.create(documents);

  console.log(`Seeded ${documents.length} items into MongoDB database ${MONGO_DB_NAME}`);
  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error('Seed failed:', error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
