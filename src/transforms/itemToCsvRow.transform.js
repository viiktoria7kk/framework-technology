import { Transform } from 'node:stream';
import toFullUrl from '#utils/toFullUrl';

function parseDueDateToEpochMs(dueDate) {
  if (typeof dueDate !== 'string' || dueDate.trim() === '') return null;

  const value = dueDate.trim();
  const plainDateMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (plainDateMatch) {
    const year = Number(plainDateMatch[1]);
    const month = Number(plainDateMatch[2]);
    const day = Number(plainDateMatch[3]);
    const parsed = Date.UTC(year, month - 1, day);
    return Number.isNaN(parsed) ? null : parsed;
  }

  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

function getIsOverdue(dueDate) {
  const dueAt = parseDueDateToEpochMs(dueDate);
  if (dueAt === null) return false;
  return dueAt < Date.now();
}

class ItemToCsvRowTransform extends Transform {
  constructor({ request, includeOverdue }) {
    super({ objectMode: true });
    this.request = request;
    this.includeOverdue = includeOverdue;
  }

  _transform(item, _encoding, callback) {
    try {
      const row = {
        id: item.id ?? '',
        name: item.name ?? '',
        course: item.course ?? '',
        grades: Array.isArray(item.grades) ? JSON.stringify(item.grades) : (item.grades ?? ''),
        dueDate: item.dueDate ?? '',
        image: toFullUrl(this.request, item.image) ?? '',
      };

      if (this.includeOverdue) {
        row.isOverdue = getIsOverdue(item.dueDate) ? 1 : 0;
      }

      callback(null, row);
    } catch (error) {
      callback(error);
    }
  }
}

export default ItemToCsvRowTransform;
