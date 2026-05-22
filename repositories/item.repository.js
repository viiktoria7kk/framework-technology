import fs from 'node:fs/promises';
import path from 'node:path';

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
  try {
    const entries = await fs.readdir(ITEMS_DIR, { withFileTypes: true });
    const files = entries
      .filter((e) => e.isFile() && e.name.endsWith('.json'))
      .filter((e) => !e.name.endsWith('.tmp.json') && !e.name.endsWith('.bak.json'))
      .map((e) => e.name);

    const items = await Promise.all(files.map((name) => readJsonFile(path.join(ITEMS_DIR, name))));

    return items.sort((a, b) => Number(a?.id ?? 0) - Number(b?.id ?? 0));
  } catch (error) {
    if (error?.code === 'ENOENT') return [];
    throw error;
  }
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
};
