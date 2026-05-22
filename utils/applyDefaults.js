function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function clone(value) {
  if (Array.isArray(value)) return value.map(clone);
  if (isPlainObject(value))
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clone(v)]));
  return value;
}

export default function applyDefaults(defaults, value) {
  if (value === undefined) return clone(defaults);

  if (Array.isArray(defaults)) {
    return value === undefined ? clone(defaults) : value;
  }

  if (isPlainObject(defaults)) {
    const input = isPlainObject(value) ? value : {};
    const keys = new Set([...Object.keys(defaults), ...Object.keys(input)]);
    const result = {};

    for (const key of keys) {
      if (input[key] === undefined) {
        result[key] = clone(defaults[key]);
      } else {
        result[key] = applyDefaults(defaults[key], input[key]);
      }
    }

    return result;
  }

  return value;
}
