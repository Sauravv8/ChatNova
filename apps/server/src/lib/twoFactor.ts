import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const APP_NAME = 'ChatSphere';
const BCRYPT_ROUNDS = 12;

// ─── TOTP ─────────────────────────────────────────────────────────────────────

export function generateTotpSecret(): { secret: string; otpauthUrl: string } {
  const generated = speakeasy.generateSecret({
    name: APP_NAME,
    length: 20,
  });
  return {
    secret: generated.base32,
    otpauthUrl: generated.otpauth_url ?? '',
  };
}

export async function generateQrCodeDataUrl(otpauthUrl: string): Promise<string> {
  return QRCode.toDataURL(otpauthUrl);
}

export function verifyTotpToken(secret: string, token: string): boolean {
  return speakeasy.totp.verify({
    secret,
    encoding: 'base32',
    token,
    window: 1, // Allow 30s clock drift
  });
}

// ─── Backup Codes ─────────────────────────────────────────────────────────────

const BACKUP_CODE_COUNT = 10;
const BACKUP_CODE_LENGTH = 8;

export function generateBackupCodes(): { plaintext: string[]; hashed: string[] } {
  const codes: string[] = Array.from({ length: BACKUP_CODE_COUNT }, () =>
    crypto.randomBytes(4).toString('hex').toUpperCase(), // e.g. "A3F21B9C"
  );

  // Truncate to BACKUP_CODE_LENGTH chars
  const plaintextCodes = codes.map((c) => c.slice(0, BACKUP_CODE_LENGTH));

  // Hash each code with bcrypt — they're single-use secrets
  const hashedCodes = plaintextCodes.map((c) =>
    bcrypt.hashSync(c, BCRYPT_ROUNDS),
  );

  return { plaintext: plaintextCodes, hashed: hashedCodes };
}

export async function verifyBackupCode(
  inputCode: string,
  hashedCodes: string[],
): Promise<{ valid: boolean; matchedIndex: number }> {
  const upper = inputCode.toUpperCase();
  for (let i = 0; i < hashedCodes.length; i++) {
    const hash = hashedCodes[i];
    if (hash && (await bcrypt.compare(upper, hash))) {
      return { valid: true, matchedIndex: i };
    }
  }
  return { valid: false, matchedIndex: -1 };
}
