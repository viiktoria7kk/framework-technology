import mongoose from 'mongoose';
import createItemModel from './db/models/item.model.js';

const itemModel = { id: null, name: 'Unknown', course: 1, grades: [], dueDate: '', image: null };

function applyDefaults(defaults, value) {
  const isPlainObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  const clone = (v) =>
    Array.isArray(v)
      ? v.map(clone)
      : isPlainObject(v)
      ? Object.fromEntries(Object.entries(v).map(([k, w]) => [k, clone(w)]))
      : v;

  if (value === undefined) return clone(defaults);
  if (Array.isArray(defaults)) return value === undefined ? clone(defaults) : value;
  if (isPlainObject(defaults)) {
    const input = isPlainObject(value) ? value : {};
    const keys = new Set([...Object.keys(defaults), ...Object.keys(input)]);
    const result = {};
    for (const key of keys) {
      result[key] = input[key] === undefined ? clone(defaults[key]) : applyDefaults(defaults[key], input[key]);
    }
    return result;
  }
  return value;
}

const data = { id: 1, name: 'Ivan', grades: [5, 4, 5], course: 2 };
const normalized = applyDefaults(itemModel, data);
const itemData = {
  _id: Number(normalized.id),
  name: normalized.name,
  course: normalized.course,
  grades: normalized.grades,
  dueDate: normalized.dueDate,
  image: normalized.image,
};

console.log('normalized', normalized);
console.log('itemData', itemData);
const Item = createItemModel(mongoose);
console.log('dueDate required', Item.schema.path('dueDate').isRequired, 'default', Item.schema.path('dueDate').defaultValue);
