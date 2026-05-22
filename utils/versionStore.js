import fs from 'node:fs/promises';
import path from 'node:path';

import atomicWriteJson from '#utils/atomicWriteJson';

const VERSION_FILE_PATH = path.join(process.cwd(), 'data', 'version.json');

export async function readVersionFile() {
  try {
    const raw = await fs.readFile(VERSION_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const modelHash = typeof parsed?.modelHash === 'string' ? parsed.modelHash : null;

    return { exists: true, modelHash };
  } catch (error) {
    if (error?.code === 'ENOENT') return { exists: false, modelHash: null };
    throw error;
  }
}

export async function writeVersionFile(modelHash) {
  const directory = path.dirname(VERSION_FILE_PATH);
  await fs.mkdir(directory, { recursive: true });
  await atomicWriteJson(VERSION_FILE_PATH, { modelHash });
}

export function getVersionFilePath() {
  return VERSION_FILE_PATH;
}
