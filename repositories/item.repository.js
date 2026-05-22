import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';

import itemModel from '#models/item.model';
import applyDefaults from '#utils/applyDefaults';
import atomicWriteJson from '#utils/atomicWriteJson';

const ITEMS_DIR = path.join(process.cwd(), 'data', 'items');

function getItemFilePath(id) {
  return path.join(ITEMS_DIR, `${id}.json`);
}

async function readJsonFile(filePath) {
  const raw = await fs.readFile(filePath, 'utf8');
  const parsed = JSON.parse(raw);
  const withDefaults = applyDefaults(itemModel, parsed);

  if (parsed?.id !== undefined) withDefaults.id = parsed.id;

  return withDefaults;
}

async function ensureItemsDir() {
  await fs.mkdir(ITEMS_DIR, { recursive: true });
}

async function listItemFiles() {
  try {
    const entries = await fs.readdir(ITEMS_DIR, { withFileTypes: true });
    return entries
      .filter((e) => e.isFile() && e.name.endsWith('.json'))
      .filter((e) => !e.name.endsWith('.tmp.json') && !e.name.endsWith('.bak.json'))
      .map((e) => e.name)
      .sort((a, b) => {
        const idA = Number(path.basename(a, '.json'));
        const idB = Number(path.basename(b, '.json'));
        if (Number.isInteger(idA) && Number.isInteger(idB)) return idA - idB;
        return a.localeCompare(b);
      })
      .map((name) => path.join(ITEMS_DIR, name));
  } catch (error) {
    if (error?.code === 'ENOENT') return [];
    throw error;
  }
}

async function* iterateItems(log = console) {
  const files = await listItemFiles();

  for (const filePath of files) {
    let item;

    try {
      item = await readJsonFile(filePath);
    } catch (error) {
      log.warn?.(
        { err: error, filePath },
        'Failed to parse item file while streaming, file was skipped.'
      );
      continue;
    }

    yield item;
  }
}

function createItemsObjectStream({ log = console } = {}) {
  return Readable.from(iterateItems(log), { objectMode: true });
}

async function getNextId() {
  try {
    const entries = await fs.readdir(ITEMS_DIR, { withFileTypes: true });

    const ids = entries
      .filter((e) => e.isFile() && e.name.endsWith('.json'))
      .map((e) => Number(path.basename(e.name, '.json')))
      .filter((n) => Number.isInteger(n) && n > 0);

    const maxId = ids.length ? Math.max(...ids) : 0;
    return maxId + 1;
  } catch (error) {
    if (error?.code === 'ENOENT') return 1;
    throw error;
  }
}

async function findAll() {
  const items = [];
  for await (const item of iterateItems()) {
    items.push(item);
  }

  return items;
}

async function findById(id) {
  try {
    return await readJsonFile(getItemFilePath(id));
  } catch (error) {
    if (error?.code === 'ENOENT') return null;
    throw error;
  }
}

async function create(data) {
  await ensureItemsDir();

  const id = await getNextId();
  const item = applyDefaults(itemModel, data);
  item.id = id;

  await atomicWriteJson(getItemFilePath(id), item);

  return item;
}

async function update(id, updates) {
  const existing = await findById(id);
  if (!existing) return null;

  const merged = applyDefaults(itemModel, { ...existing, ...updates, id: existing.id });
  await atomicWriteJson(getItemFilePath(id), merged);

  return merged;
}

async function remove(id) {
  try {
    await fs.unlink(getItemFilePath(id));
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}

export default {
  findAll,
  findById,
  create,
  update,
  remove,
  createItemsObjectStream,
  listItemFiles,
};
