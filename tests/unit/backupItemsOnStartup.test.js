import { describe, it, expect, vi } from 'vitest';
import backupItemsOnStartup from '../../utils/backupItemsOnStartup.js';

vi.mock('../../services/backup.service.js', () => ({
  default: {
    createStartupBackup: vi.fn(),
  },
}));

import backupService from '../../services/backup.service.js';

describe('backupItemsOnStartup', () => {
  it('calls createStartupBackup with items from repository', async () => {
    const items = [{ id: 1, name: 'A', course: 1, grades: [], dueDate: '' }];
    const itemRepository = { findAll: vi.fn(async () => items) };
    const log = { info: vi.fn(), warn: vi.fn() };

    backupService.createStartupBackup.mockResolvedValue({
      backupFileName: '2024-01-01T00-00-00-000Z.gz',
      processedFiles: 1,
    });

    await backupItemsOnStartup({ itemRepository, log });

    expect(backupService.createStartupBackup).toHaveBeenCalledWith(
      expect.objectContaining({ items })
    );
    expect(log.info).toHaveBeenCalled();
  });

  it('returns early without logging when backup returns null', async () => {
    const itemRepository = { findAll: vi.fn(async () => []) };
    const log = { info: vi.fn(), warn: vi.fn() };

    backupService.createStartupBackup.mockResolvedValue(null);

    await backupItemsOnStartup({ itemRepository, log });

    expect(log.info).not.toHaveBeenCalled();
  });

  it('logs warning when backup throws an error', async () => {
    const itemRepository = { findAll: vi.fn(async () => [{ id: 1 }]) };
    const log = { info: vi.fn(), warn: vi.fn() };

    backupService.createStartupBackup.mockRejectedValue(new Error('Disk full'));

    await backupItemsOnStartup({ itemRepository, log });

    expect(log.warn).toHaveBeenCalledWith(
      expect.objectContaining({ err: expect.any(Error) }),
      expect.any(String)
    );
  });
});
