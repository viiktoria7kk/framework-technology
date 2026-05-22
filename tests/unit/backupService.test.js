import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import backupService from '../../services/backup.service.js';

describe('backupService.isValidBackupTimestamp', () => {
  it('accepts valid timestamp format', () => {
    expect(backupService.isValidBackupTimestamp('2024-01-15T10-30-00-000Z')).toBe(true);
  });

  it('rejects timestamp without T separator', () => {
    expect(backupService.isValidBackupTimestamp('2024-01-15 10:30:00')).toBe(false);
  });

  it('rejects empty string', () => {
    expect(backupService.isValidBackupTimestamp('')).toBe(false);
  });

  it('rejects random string', () => {
    expect(backupService.isValidBackupTimestamp('not-a-timestamp')).toBe(false);
  });

  it('rejects null', () => {
    expect(backupService.isValidBackupTimestamp(null)).toBe(false);
  });
});

describe('backupService.getBackupArchivePath', () => {
  it('returns path for valid timestamp', () => {
    const ts = '2024-01-15T10-30-00-000Z';
    const result = backupService.getBackupArchivePath({ timestamp: ts });
    expect(result).toMatch(/\.gz$/);
    expect(result).toContain(ts);
  });

  it('returns null for invalid timestamp', () => {
    const result = backupService.getBackupArchivePath({ timestamp: 'bad-ts' });
    expect(result).toBeNull();
  });

  it('uses custom backupsDir', () => {
    const ts = '2024-06-01T12-00-00-000Z';
    const customDir = path.join('custom', 'dir');
    const result = backupService.getBackupArchivePath({ timestamp: ts, backupsDir: customDir });
    expect(result).toContain(customDir);
  });
});

describe('backupService.createStartupBackup', () => {
  let tmpDir;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'backup-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('returns null and skips when items array is empty', async () => {
    const result = await backupService.createStartupBackup({
      items: [],
      backupsDir: tmpDir,
      log: { info: () => {} },
    });

    expect(result).toBeNull();
    expect(fs.readdirSync(tmpDir)).toHaveLength(0);
  });

  it('creates a .gz file when items are provided', async () => {
    const items = [
      { id: 1, name: 'Alice', course: 1, grades: [90], dueDate: '', image: null },
    ];

    const result = await backupService.createStartupBackup({
      items,
      backupsDir: tmpDir,
      log: { info: () => {} },
    });

    expect(result).not.toBeNull();
    expect(result.backupFileName).toMatch(/\.gz$/);
    expect(result.processedFiles).toBe(1);

    const files = fs.readdirSync(tmpDir);
    expect(files).toHaveLength(1);
    expect(files[0]).toBe(result.backupFileName);
  });

  it('keeps only the last N backups', async () => {
    const items = [{ id: 1, name: 'A', course: 1, grades: [], dueDate: '' }];

    for (let i = 0; i < 4; i++) {
      await backupService.createStartupBackup({
        items,
        backupsDir: tmpDir,
        keepLast: 2,
        log: { info: () => {} },
      });
      await new Promise((r) => setTimeout(r, 10));
    }

    const files = fs.readdirSync(tmpDir);
    expect(files.length).toBeLessThanOrEqual(2);
  });
});
