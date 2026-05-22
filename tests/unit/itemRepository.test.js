import { describe, it, expect, vi } from 'vitest';
import { createItemRepository } from '../../repositories/item.repository.js';

const SAMPLE = { id: 1, name: 'Alice', course: 1, grades: [90], dueDate: '2024-06-01', image: null };

function makeDb({ rows = [], insertId = 1, affectedRows = 1 } = {}) {
  const deleteChain = { where: vi.fn().mockResolvedValue([{ affectedRows }]) };
  const updateChain = { set: vi.fn().mockReturnThis(), where: vi.fn().mockResolvedValue([]) };
  const insertChain = { values: vi.fn().mockResolvedValue([{ insertId }]) };

  const chain = {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue(rows),
    orderBy: vi.fn().mockResolvedValue(rows),
    insert: vi.fn().mockReturnValue(insertChain),
    update: vi.fn().mockReturnValue(updateChain),
    delete: vi.fn().mockReturnValue(deleteChain),
    _insertChain: insertChain,
    _updateChain: updateChain,
    _deleteChain: deleteChain,
  };

  return chain;
}

describe('createItemRepository', () => {
  describe('findAll', () => {
    it('returns all items in order', async () => {
      const data = [SAMPLE, { ...SAMPLE, id: 2, name: 'Bob' }];
      const db = makeDb({ rows: data });
      const repo = createItemRepository(db);

      const result = await repo.findAll();
      expect(result).toHaveLength(2);
      expect(db.select).toHaveBeenCalled();
    });
  });

  describe('findById', () => {
    it('returns item when found', async () => {
      const db = makeDb({ rows: [SAMPLE] });
      const repo = createItemRepository(db);

      const result = await repo.findById(1);
      expect(result).toEqual(SAMPLE);
    });

    it('returns null when item not found', async () => {
      const db = makeDb({ rows: [] });
      const repo = createItemRepository(db);

      const result = await repo.findById(999);
      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('inserts item and returns it by insertId', async () => {
      const insertId = 7;
      const db = makeDb({ rows: [{ ...SAMPLE, id: insertId }], insertId });
      const repo = createItemRepository(db);

      const result = await repo.create({ name: 'New', course: 2, grades: [80], dueDate: '' });

      expect(db.insert).toHaveBeenCalled();
      expect(result).toMatchObject({ id: insertId });
    });

    it('applies default values for missing fields', async () => {
      const db = makeDb({ rows: [{ id: 1, name: 'Unknown', course: 1, grades: [], dueDate: '', image: null }] });
      const repo = createItemRepository(db);

      await repo.create({});

      expect(db._insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Unknown', course: 1 })
      );
    });
  });

  describe('update', () => {
    it('returns null when item not found', async () => {
      const db = makeDb({ rows: [] });
      const repo = createItemRepository(db);

      const result = await repo.update(999, { name: 'Ghost' });
      expect(result).toBeNull();
    });

    it('updates item and returns refreshed record', async () => {
      const updated = { ...SAMPLE, name: 'Alice Updated' };
      const db = makeDb({ rows: [SAMPLE] });

      let callCount = 0;
      db.where.mockImplementation(async () => {
        callCount++;
        if (callCount === 1) return [SAMPLE];
        return [updated];
      });
      db._updateChain.where.mockResolvedValue([]);

      const repo = createItemRepository(db);
      const result = await repo.update(1, { name: 'Alice Updated' });

      expect(result).toMatchObject({ name: 'Alice Updated' });
    });
  });

  describe('remove', () => {
    it('returns true when row was deleted', async () => {
      const db = makeDb({ affectedRows: 1 });
      const repo = createItemRepository(db);

      const result = await repo.remove(1);
      expect(result).toBe(true);
    });

    it('returns false when no row was deleted', async () => {
      const db = makeDb({ affectedRows: 0 });
      const repo = createItemRepository(db);

      const result = await repo.remove(999);
      expect(result).toBe(false);
    });
  });

  describe('createItemsObjectStream', () => {
    it('returns a readable stream that yields items', async () => {
      const data = [SAMPLE, { ...SAMPLE, id: 2 }];
      const db = makeDb({ rows: data });
      const repo = createItemRepository(db);

      const stream = repo.createItemsObjectStream();
      const collected = [];

      for await (const item of stream) {
        collected.push(item);
      }

      expect(collected).toHaveLength(2);
    });
  });
});
