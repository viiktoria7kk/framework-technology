import { Transform } from 'node:stream';
import toFullUrl from '#utils/toFullUrl';

class ItemToNdjsonTransform extends Transform {
  constructor({ request }) {
    super({ objectMode: true });
    this.request = request;
  }

  _transform(item, _encoding, callback) {
    try {
      const payload = {
        ...item,
        image: toFullUrl(this.request, item.image),
      };

      callback(null, `${JSON.stringify(payload)}\n`);
    } catch (error) {
      callback(error);
    }
  }
}

export default ItemToNdjsonTransform;
