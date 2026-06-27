// Express Request augmentation — adds our JWT payload fields to req.user
// Placed in the dedicated types/ directory to avoid conflicts with middleware files.

declare global {
  namespace Express {
    interface User {
      userId: string;
      role: string;
      iat: number;
      exp: number;
    }
  }
}

export {};
