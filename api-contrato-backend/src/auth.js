// Demo-only bearer tokens. Format: token.simple.<userId>.demo
// This is intentionally predictable for a local exercise; it is NOT real security.

function issueToken(userId) {
  return `token.simple.${userId}.demo`;
}

function readBearer(request) {
  const header = request.get('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match ? match[1].trim() : null;
}

function requireAuth(store) {
  return (request, response, next) => {
    const token = readBearer(request);
    if (!token) {
      return response.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Se requiere un token bearer válido.'
      });
    }

    const userId = token.startsWith('token.simple.') ? token.split('.')[2] : null;
    const user = store.users.find((candidate) => candidate.id === userId);

    if (!user || issueToken(user.id) !== token) {
      return response.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'El token bearer no es válido.'
      });
    }

    request.user = user;
    return next();
  };
}

function requireAdmin(request, response, next) {
  if (request.user.role !== 'admin') {
    return response.status(403).json({
      error: 'FORBIDDEN',
      message: 'Esta operación requiere el rol administrador/docente.'
    });
  }
  return next();
}

module.exports = { issueToken, requireAuth, requireAdmin };
