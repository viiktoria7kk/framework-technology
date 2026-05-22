import { stringify } from 'csv-stringify';
import { parse as parseCsv } from 'csv-parse/sync';
import Ajv from 'ajv';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

import ERROR_MESSAGES from '#constants/errorMessages';
import HTTP from '#constants/httpStatus';
import { REDIS_KEYS, REDIS_TTL } from '#constants/redisKeys';
import itemEventsService from '#services/itemEvents.service';
import itemImportRecordSchema from '#schemas/itemImportRecord.schema';
import ItemToCsvRowTransform from '#transforms/itemToCsvRow.transform';
import ItemToNdjsonTransform from '#transforms/itemToNdjson.transform';
import toFullUrl from '#utils/toFullUrl';

async function invalidateItemsCache(redis) {
  const keys = await redis.keys(REDIS_KEYS.ITEMS_PATTERN);
  if (keys.length > 0) {
    await redis.del(keys);
  }
}

const ajv = new Ajv({ allErrors: true });
const validateImportRecord = ajv.compile(itemImportRecordSchema);

async function exportItemsCsv(request, reply) {
  const itemRepository = request.server.itemRepository;
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/items/export' });
  const shouldTransform = Boolean(request.query?.transform);
  const columns = shouldTransform
    ? ['id', 'name', 'course', 'grades', 'dueDate', 'image', 'isOverdue']
    : ['id', 'name', 'course', 'grades', 'dueDate', 'image'];

  const source = itemRepository.createItemsObjectStream({ log: request.log });
  const toCsvRows = new ItemToCsvRowTransform({
    request,
    includeOverdue: shouldTransform,
  });
  const csvStringifier = stringify({ header: true, columns });

  reply.hijack();
  reply.raw.statusCode = HTTP.OK;
  reply.raw.setHeader('Content-Type', 'text/csv; charset=utf-8');
  reply.raw.setHeader('Content-Disposition', 'attachment; filename="items.csv"');

  try {
    await pipeline(source, toCsvRows, csvStringifier, reply.raw);
  } catch (error) {
    if (error?.name === 'AbortError' || error?.code === 'ERR_STREAM_PREMATURE_CLOSE') return;

    request.log.error({ err: error }, 'Failed to stream CSV export.');
    if (!reply.raw.writableEnded) {
      reply.raw.destroy(error);
    }
  }
}

async function streamItemsNdjson(request, reply) {
  const itemRepository = request.server.itemRepository;
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/items/stream' });
  const source = itemRepository.createItemsObjectStream({ log: request.log });
  const ndjsonTransform = new ItemToNdjsonTransform({ request });
  const stream = source.pipe(ndjsonTransform);
  const responseStream = Readable.from(stream);

  stream.on('error', (error) => {
    request.log.error({ err: error }, 'Failed to stream NDJSON items.');
  });

  return reply.type('application/x-ndjson').code(HTTP.OK).send(responseStream);
}

async function getItemsPaginated(request, reply) {
  const { itemRepository, redis } = request.server;
  const page = request.query?.page ?? 1;
  const limit = request.query?.limit ?? 10;

  itemEventsService.emitEndpointHit({
    method: request.method,
    endpoint: '/items',
    page,
    limit,
  });

  const cacheKey = REDIS_KEYS.ITEMS_PAGE(page, limit);
  const cached = await redis.get(cacheKey);
  if (cached) {
    return reply.code(HTTP.OK).send(JSON.parse(cached));
  }

  const allItems = await itemRepository.findAll();
  const total = allItems.length;
  const totalPages = Math.ceil(total / limit);

  const offset = (page - 1) * limit;
  const data = allItems.slice(offset, offset + limit).map((item) => ({
    ...item,
    image: toFullUrl(request, item.image),
  }));

  const response = { data, total, page, limit, totalPages };
  await redis.set(cacheKey, JSON.stringify(response), 'EX', REDIS_TTL.ITEMS);

  return reply.code(HTTP.OK).send(response);
}

async function getItemDetails(request, reply) {
  const itemRepository = request.server.itemRepository;
  const id = Number(request.params?.id);
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/items/:id/details', id });

  const item = await itemRepository.findById(id);
  if (!item) {
    return reply.notFound(ERROR_MESSAGES.ITEM_NOT_FOUND);
  }

  const referenceList = await request.server.referenceStore.getReferenceList(request.server.config.EXTERNAL_REFERENCE_URL);
  const referenceFromExternal = Array.isArray(referenceList)
    ? referenceList.find((entry) => Number(entry?.id) === Number(item?.course))
    : null;

  const reference = referenceFromExternal
    ? {
        id: Number(referenceFromExternal.id),
        name:
          typeof referenceFromExternal.name === 'string'
            ? referenceFromExternal.name
            : String(referenceFromExternal.name ?? ''),
        credits: Number.isFinite(Number(referenceFromExternal.credits))
          ? Number(referenceFromExternal.credits)
          : null,
      }
    : {
        id: null,
        name: null,
        credits: null,
      };

  return reply.code(HTTP.OK).send({
    item: {
      ...item,
      image: toFullUrl(request, item.image),
    },
    reference,
  });
}

export default {
  getItemDetails,
  getItemsPaginated,
  exportItemsCsv,
  streamItemsNdjson,
  importItems,
  uploadItemImage,
};

function parseGrades(value) {
  if (Array.isArray(value)) return value.map((v) => Number(v)).filter((n) => Number.isFinite(n));
  if (value === undefined || value === null) return [];

  const raw = String(value).trim();
  if (!raw) return [];

  if (raw.startsWith('[')) {
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('Invalid grades JSON');
    }
    if (!Array.isArray(parsed)) return [];
    return parsed.map((v) => Number(v)).filter((n) => Number.isFinite(n));
  }

  return raw
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function normalizeRecord(record) {
  if (!isPlainObject(record)) return record;

  const normalized = { ...record };

  if (normalized.id !== undefined && normalized.id !== null) normalized.id = Number(normalized.id);
  if (normalized.name !== undefined && normalized.name !== null)
    normalized.name = String(normalized.name);
  if (normalized.course !== undefined && normalized.course !== null)
    normalized.course = Number(normalized.course);
  normalized.grades = parseGrades(normalized.grades);
  if (normalized.dueDate !== undefined && normalized.dueDate !== null)
    normalized.dueDate = String(normalized.dueDate);
  if (normalized.image !== undefined && normalized.image !== null)
    normalized.image = String(normalized.image);

  if (normalized.dueDate === '') delete normalized.dueDate;
  if (normalized.image === '') delete normalized.image;

  return normalized;
}

function formatAjvErrors(errors) {
  if (!Array.isArray(errors) || errors.length === 0) return 'Validation failed';

  return errors
    .map((e) => {
      const location = e.instancePath || e.schemaPath || '';
      const message = e.message || 'invalid';
      return `${location} ${message}`.trim();
    })
    .join('; ');
}

async function importItems(request, reply) {
  const itemRepository = request.server.itemRepository;
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/items/import' });
  const file = await request.file();
  if (!file) return reply.badRequest('File is required');

  const buffer = await file.toBuffer();
  const filename = file.filename || '';
  const ext = path.extname(filename).toLowerCase();
  const mimetype = file.mimetype || '';

  const isJson = ext === '.json' || mimetype.includes('json');
  const isCsv = ext === '.csv' || mimetype.includes('csv');

  if (!isJson && !isCsv) {
    return reply.badRequest('Unsupported file format. Use CSV or JSON.');
  }

  let records;
  try {
    if (isJson) {
      const parsed = JSON.parse(buffer.toString('utf8'));
      if (Array.isArray(parsed)) records = parsed;
      else if (Array.isArray(parsed?.items)) records = parsed.items;
      else if (parsed && typeof parsed === 'object') records = [parsed];
      else records = [];
    } else {
      records = parseCsv(buffer, { columns: true, skip_empty_lines: true, trim: true });
    }
  } catch (error) {
    return reply.badRequest(
      `Failed to parse ${isJson ? 'JSON' : 'CSV'} file: ${error instanceof Error ? error.message : String(error)}`
    );
  }

  const rejected = [];
  let imported = 0;

  for (let i = 0; i < records.length; i += 1) {
    const recordNumber = i + 1;
    let normalized;

    try {
      normalized = normalizeRecord(records[i]);
    } catch (error) {
      rejected.push({
        index: recordNumber,
        reason: error instanceof Error ? error.message : String(error),
      });
      continue;
    }

    if (!isPlainObject(normalized)) {
      rejected.push({ index: recordNumber, reason: 'Record is not an object' });
      continue;
    }

    if (!validateImportRecord(normalized)) {
      rejected.push({ index: recordNumber, reason: formatAjvErrors(validateImportRecord.errors) });
      continue;
    }

    try {
      const createdItem = await itemRepository.create(normalized);
      const payload = {
        ...createdItem,
        image: toFullUrl(request, createdItem?.image),
      };
      itemEventsService.emitCreated(payload);
      imported += 1;
    } catch (error) {
      rejected.push({
        index: recordNumber,
        reason: `Failed to save: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  if (imported > 0) {
    await invalidateItemsCache(request.server.redis);
  }

  return reply.code(HTTP.OK).send({
    imported,
    rejected: rejected.length,
    rejectedItems: rejected,
  });
}

async function uploadItemImage(request, reply) {
  const itemRepository = request.server.itemRepository;
  const id = Number(request.params?.id);
  itemEventsService.emitEndpointHit({ method: request.method, endpoint: '/items/:id/image', id });

  const existing = await itemRepository.findById(id);
  if (!existing) return reply.notFound(ERROR_MESSAGES.ITEM_NOT_FOUND);

  const file = await request.file({
    limits: {
      fileSize: 5 * 1024 * 1024,
      files: 1,
    },
  });

  if (!file) return reply.badRequest('File is required');

  if (file.mimetype !== 'image/jpeg' && file.mimetype !== 'image/png') {
    return reply.badRequest('Only image/jpeg and image/png are allowed');
  }

  const extension = file.mimetype === 'image/png' ? 'png' : 'jpg';
  const uploadsDir = path.join(process.cwd(), 'uploads', String(id));
  const fileName = `image.${extension}`;
  const finalPath = path.join(uploadsDir, fileName);
  const tmpPath = path.join(uploadsDir, `${fileName}.tmp`);

  await fs.mkdir(uploadsDir, { recursive: true });

  const buffer = await file.toBuffer();

  try {
    await fs.writeFile(tmpPath, buffer);
    await fs.rename(tmpPath, finalPath);
  } catch (error) {
    try {
      await fs.rm(tmpPath, { force: true });
    } catch {
      // best-effort cleanup
    }
    throw error;
  }

  const relativePath = `/${id}/${fileName}`;
  const updated = await itemRepository.update(id, { image: relativePath });
  const payload = {
    ...updated,
    image: toFullUrl(request, updated?.image),
  };
  itemEventsService.emitUpdated(payload);
  await invalidateItemsCache(request.server.redis);

  return reply.code(HTTP.OK).send({
    message: 'Image uploaded',
    item: payload,
  });
}
