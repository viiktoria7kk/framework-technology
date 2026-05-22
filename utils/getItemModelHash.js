import crypto from 'node:crypto';

import itemModel from '#models/item.model';

export default function getItemModelHash() {
  return crypto.createHash('md5').update(JSON.stringify(itemModel)).digest('hex');
}
