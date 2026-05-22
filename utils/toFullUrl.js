function getRequestOrigin(request) {
  const forwardedProto = request.headers['x-forwarded-proto'];
  const protocol =
    typeof forwardedProto === 'string' ? forwardedProto.split(',')[0].trim() : request.protocol;
  const host = request.headers.host;

  if (!host) return null;
  return `${protocol || 'http'}://${host}`;
}

export default function toFullUrl(request, value) {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'string') return null;
  if (value === '') return '';

  if (value.startsWith('http://') || value.startsWith('https://')) return value;

  const origin = getRequestOrigin(request);
  if (!origin) return value;

  if (value.startsWith('/')) return `${origin}${value}`;
  return `${origin}/${value}`;
}
