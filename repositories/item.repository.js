import { Readable } from 'node:stream';

import itemModel from '#models/item.model';
import applyDefaults from '#utils/applyDefaults';
import createItemModel from '../db/models/item.model.js';

function serializeItem(item) {
  if (!item) return null;
  const serialized = { ...item };

  if (serialized._id !== undefined) {
    serialized.id = serialized._id;
    delete serialized._id;
  }

  delete serialized.__v;
  return serialized;
}

export default function createItemRepository(db) {
  const Item = createItemModel(db);

  async function* iterateItems(log = console) {
    const cursor = Item.find().sort({ _id: 1 }).lean().cursor();

    for await (const doc of cursor) {
      try {
        yield serializeItem(doc);
      } catch (error) {
        log.warn?.({ err: error, doc }, 'Failed to serialize item document.');
      }
    }
  }

  function createItemsObjectStream({ log = console } = {}) {
    return Readable.from(iterateItems(log), { objectMode: true });
  }

  async function getNextId() {
    const lastItem = await Item.findOne().sort({ _id: -1 }).select({ _id: 1 }).lean();
    const maxId = lastItem?._id ?? 0;
    return maxId + 1;
  }

  async function findAll() {
    const items = await Item.find().sort({ _id: 1 }).lean();
    return items.map(serializeItem);
  }

  async function findById(id) {
    const item = await Item.findById(Number(id)).lean();
    return serializeItem(item);
  }

  async function create(data) {
    const input = applyDefaults(itemModel, data);
    const id = Number(input.id ?? (await getNextId()));

    const itemData = {
      _id: id,
      name: input.name,
      course: input.course,
      grades: input.grades,
      dueDate: input.dueDate ?? '',
      image: input.image ?? null,
    };

    const created = await Item.create(itemData);
    return serializeItem(created.toObject({ virtuals: true }));
  }

  async function update(id, updates) {
    const existing = await findById(id);
    if (!existing) return null;

    const merged = applyDefaults(itemModel, { ...existing, ...updates, id: Number(existing.id) });

    const updated = await Item.findByIdAndUpdate(
      Number(id),
      {
        name: merged.name,
        course: merged.course,
        grades: merged.grades,
        dueDate: merged.dueDate,
        image: merged.image,
      },
      { new: true }
    );

    return serializeItem(updated?.toObject({ virtuals: true }));
  }

  async function remove(id) {
    const deleted = await Item.findByIdAndDelete(Number(id));
    return Boolean(deleted);
  }

  return {
    findAll,
    findById,
    create,
    update,
    remove,
    createItemsObjectStream,
  };
}

