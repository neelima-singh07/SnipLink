import { randomInt } from 'node:crypto';

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const DEFAULT_LENGTH = 7;

export function generateShortCode(length = DEFAULT_LENGTH) {
  let code = '';

  // randomInt uses a cryptographically secure RNG without modulo bias.
  for (let i = 0; i < length; i += 1) {
    code += ALPHABET[randomInt(0, ALPHABET.length)];
  }

  return code;
}
