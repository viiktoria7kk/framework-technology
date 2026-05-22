import HTTP from '#constants/httpStatus';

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

  request.session.userId = user.id;
  request.session.email = user.email;

  return reply.code(HTTP.OK).send({ message: 'Logged in', user });
}

async function logout(request, reply) {
  await request.session.destroy();
  return reply.code(HTTP.NO_CONTENT).send();
}

export default { register, login, logout };
