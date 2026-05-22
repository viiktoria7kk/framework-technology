import { randomUUID } from 'node:crypto';
import HTTP from '#constants/httpStatus';
import { REDIS_TTL } from '#constants/redisKeys';

async function register(request, reply) {
  const { authService } = request.server;
  const { email, password } = request.body;

  const user = await authService.register({ email, password });

  return reply.code(HTTP.CREATED).send({ message: 'Registered', user });
}

async function login(request, reply) {
  const { authService } = request.server;
  const { email, password } = request.body;

  const user = await authService.login({ email, password });

  const jti = randomUUID();
  const accessToken = request.server.jwt.sign(
    { sub: user.id, email: user.email, jti },
    { expiresIn: '15m' }
  );

  const refreshToken = request.server.jwt.sign(
    { sub: user.id },
    { expiresIn: '7d' }
  );

  await authService.saveRefreshToken(user.id, refreshToken);

  return reply
    .setCookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'strict',
      path: '/',
      maxAge: REDIS_TTL.REFRESH,
    })
    .code(HTTP.OK)
    .send({ accessToken });
}

async function refresh(request, reply) {
  const { authService } = request.server;
  const refreshToken = request.cookies?.refreshToken;

  if (!refreshToken) {
    return reply.unauthorized('Refresh token missing');
  }

  let decoded;
  try {
    decoded = request.server.jwt.verify(refreshToken);
  } catch {
    return reply.unauthorized('Invalid refresh token');
  }

  const userId = decoded.sub;
  const storedToken = await authService.getRefreshToken(userId);

  if (!storedToken || storedToken !== refreshToken) {
    return reply.unauthorized('Refresh token is invalid or expired');
  }

  const jti = randomUUID();
  const accessToken = request.server.jwt.sign(
    { sub: userId, jti },
    { expiresIn: '15m' }
  );

  return reply.code(HTTP.OK).send({ accessToken });
}

async function logout(request, reply) {
  const { authService } = request.server;
  const user = request.user;

  const { jti, exp, sub } = user;
  const ttl = Math.max(exp - Math.floor(Date.now() / 1000), 0);

  await authService.blacklistToken(jti, ttl);
  await authService.deleteRefreshToken(sub);

  return reply.clearCookie('refreshToken', { path: '/' }).code(HTTP.NO_CONTENT).send();
}

export default { register, login, refresh, logout };
