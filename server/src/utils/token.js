import jwt from 'jsonwebtoken';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error('JWT_SECRET is not defined in environment variables.');
  }
  return secret;
}

export function signAccessToken(userId) {
  const expiresIn = process.env.JWT_EXPIRES_IN?.trim() || '7d';
  return jwt.sign({ sub: String(userId) }, getJwtSecret(), { expiresIn });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret());
}
