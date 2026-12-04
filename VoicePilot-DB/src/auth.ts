import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { Request, Response, NextFunction } from "express";
import { prisma } from "./client";

export type SafeUser = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  verified: boolean;
  availability: string;
  voiceIntroText: string | null;
};

export type AuthRequest = Request & {
  auth?: {
    user: SafeUser;
    tokenHash: string;
  };
};

export const hashToken = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export const normalizeEmail = (value: string) => value.trim().toLowerCase();
export const normalizePhone = (value: string) => {
  const digits = value.replace(/\D/g, "");
  return `+${digits}`;
};

export const toSafeUser = (user: {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  emailVerifiedAt: Date | null;
  availability: string;
  voiceIntroText: string | null;
}): SafeUser => ({
  id: user.id,
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  verified: Boolean(user.emailVerifiedAt),
  availability: user.availability,
  voiceIntroText: user.voiceIntroText
});

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, passwordHash: string | null) {
  if (!passwordHash) return false;
  if (passwordHash.startsWith("demo-sha256:")) {
    return passwordHash === `demo-sha256:${hashToken(password)}`;
  }
  return bcrypt.compare(password, passwordHash);
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const days = Number(process.env.SESSION_DAYS ?? 30);
  await prisma.session.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000)
    }
  });
  return token;
}

export async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authorization = req.header("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const tokenHash = hashToken(token);
  const session = await prisma.session.findFirst({
    where: {
      tokenHash,
      revokedAt: null,
      expiresAt: { gt: new Date() }
    },
    include: { user: true }
  });

  if (!session || session.user.deletedAt) {
    res.status(401).json({ error: "Session is invalid or expired." });
    return;
  }

  req.auth = { user: toSafeUser(session.user), tokenHash };
  next();
}
