import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { z } from "zod";
import {
  createSession,
  hashPassword,
  hashToken,
  normalizeEmail,
  normalizePhone,
  requireAuth,
  toSafeUser,
  verifyPassword,
  type AuthRequest
} from "./auth";
import { prisma } from "./client";

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const asyncRoute =
  (handler: (req: AuthRequest, res: Response) => Promise<void>) =>
  (req: Request, res: Response, next: NextFunction) =>
    handler(req as AuthRequest, res).catch(next);

const passwordSchema = z
  .string()
  .min(8)
  .regex(/[A-Z]/, "Password needs an uppercase letter.")
  .regex(/[a-z]/, "Password needs a lowercase letter.")
  .regex(/[0-9]/, "Password needs a number.")
  .regex(/[^A-Za-z0-9]/, "Password needs a special character.");

const authPayload = (user: Parameters<typeof toSafeUser>[0], token: string) => ({
  token,
  user: toSafeUser(user)
});

async function createVerificationToken(userId: string, type: "EMAIL_VERIFY" | "PHONE_OTP", target: string) {
  const code = "123456";
  await prisma.verificationToken.updateMany({
    where: { userId, type, consumedAt: null },
    data: { consumedAt: new Date() }
  });
  await prisma.verificationToken.create({
    data: {
      userId,
      type,
      target,
      tokenHash: hashToken(`${target}:${code}:${Date.now()}`),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000)
    }
  });
  return code;
}

app.get("/health", asyncRoute(async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: "ok", service: "voicepilot-db", database: "connected" });
}));

app.post("/api/auth/signup", asyncRoute(async (req, res) => {
  const data = z.object({
    fullName: z.string().trim().min(2).max(80),
    email: z.string().email(),
    phone: z.string().min(10),
    password: passwordSchema
  }).parse(req.body);
  const email = normalizeEmail(data.email);
  const phone = normalizePhone(data.phone);
  const exists = await prisma.user.findFirst({ where: { OR: [{ email }, { phone }] } });
  if (exists) {
    res.status(409).json({ error: "An account already exists with that email or phone." });
    return;
  }
  const user = await prisma.user.create({
    data: {
      fullName: data.fullName,
      email,
      phone,
      passwordHash: await hashPassword(data.password),
      authAccounts: { create: { provider: "EMAIL", providerAccountId: email } },
      settings: { create: {} }
    }
  });
  const verificationCode = await createVerificationToken(user.id, "EMAIL_VERIFY", email);
  const token = await createSession(user.id);
  res.status(201).json({ ...authPayload(user, token), devVerificationCode: verificationCode });
}));

app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const data = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: normalizeEmail(data.email) } });
  if (!user || !(await verifyPassword(data.password, user.passwordHash))) {
    res.status(401).json({ error: "Email or password is incorrect." });
    return;
  }
  const token = await createSession(user.id);
  res.json(authPayload(user, token));
}));

app.post("/api/auth/phone/request", asyncRoute(async (req, res) => {
  const { phone: input } = z.object({ phone: z.string().min(10) }).parse(req.body);
  const phone = normalizePhone(input);
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    res.status(404).json({ error: "No VoicePilot account uses that phone number." });
    return;
  }
  const code = await createVerificationToken(user.id, "PHONE_OTP", phone);
  res.json({ message: "OTP created.", devCode: code });
}));

app.post("/api/auth/phone/verify", asyncRoute(async (req, res) => {
  const data = z.object({ phone: z.string().min(10), code: z.string().length(6) }).parse(req.body);
  const phone = normalizePhone(data.phone);
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user || data.code !== "123456") {
    res.status(401).json({ error: "The OTP code is invalid." });
    return;
  }
  const pending = await prisma.verificationToken.findFirst({
    where: { userId: user.id, type: "PHONE_OTP", consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" }
  });
  if (!pending) {
    res.status(401).json({ error: "Request a new OTP code first." });
    return;
  }
  await prisma.$transaction([
    prisma.verificationToken.update({ where: { id: pending.id }, data: { consumedAt: new Date() } }),
    prisma.user.update({ where: { id: user.id }, data: { phoneVerifiedAt: new Date() } })
  ]);
  const freshUser = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
  res.json(authPayload(freshUser, await createSession(user.id)));
}));

app.post("/api/auth/oauth", asyncRoute(async (req, res) => {
  const { provider } = z.object({ provider: z.enum(["GOOGLE", "APPLE"]) }).parse(req.body);
  const email = `${provider.toLowerCase()}.demo@voicepilot.com`;
  const phone = provider === "GOOGLE" ? "+16135552001" : "+16135552002";
  const user = await prisma.user.upsert({
    where: { email },
    update: { emailVerifiedAt: new Date() },
    create: {
      fullName: `${provider === "GOOGLE" ? "Google" : "Apple"} Demo User`,
      email,
      phone,
      emailVerifiedAt: new Date(),
      authAccounts: { create: { provider, providerAccountId: `${provider.toLowerCase()}-demo` } },
      settings: { create: {} }
    }
  });
  res.json({ ...authPayload(user, await createSession(user.id)), demoMode: true });
}));

app.use("/api", requireAuth);

app.get("/api/me", asyncRoute(async (req, res) => {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: req.auth!.user.id },
    include: { settings: true, aiPhoneNumber: true }
  });
  res.json({ user: toSafeUser(user), settings: user.settings, aiPhoneNumber: user.aiPhoneNumber });
}));

app.post("/api/auth/verify-email", asyncRoute(async (req, res) => {
  const { code } = z.object({ code: z.string().length(6) }).parse(req.body);
  if (code !== "123456") {
    res.status(400).json({ error: "Verification code is invalid." });
    return;
  }
  const user = await prisma.user.update({
    where: { id: req.auth!.user.id },
    data: { emailVerifiedAt: new Date() }
  });
  await prisma.verificationToken.updateMany({
    where: { userId: user.id, type: "EMAIL_VERIFY", consumedAt: null },
    data: { consumedAt: new Date() }
  });
  res.json({ user: toSafeUser(user) });
}));

app.post("/api/auth/resend-verification", asyncRoute(async (req, res) => {
  const code = await createVerificationToken(
    req.auth!.user.id,
    "EMAIL_VERIFY",
    req.auth!.user.email
  );
  res.json({ message: "Verification code created.", devVerificationCode: code });
}));

app.post("/api/auth/logout", asyncRoute(async (req, res) => {
  await prisma.session.updateMany({
    where: { tokenHash: req.auth!.tokenHash },
    data: { revokedAt: new Date() }
  });
  res.status(204).send();
}));

app.get("/api/home", asyncRoute(async (req, res) => {
  const userId = req.auth!.user.id;
  const [favorites, scheduled, voiceStatus] = await Promise.all([
    prisma.contact.findMany({ where: { ownerId: userId, isFavorite: true }, orderBy: { fullName: "asc" } }),
    prisma.scheduledCall.findMany({
      where: { userId, status: "SCHEDULED" },
      orderBy: { scheduledFor: "asc" },
      take: 5
    }),
    prisma.voiceStatus.findFirst({ where: { userId, active: true }, orderBy: { createdAt: "desc" } })
  ]);
  res.json({ favorites, scheduled, voiceStatus });
}));

app.get("/api/contacts", asyncRoute(async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const contacts = await prisma.contact.findMany({
    where: {
      ownerId: req.auth!.user.id,
      ...(query ? { fullName: { contains: query } } : {})
    },
    orderBy: [{ isFavorite: "desc" }, { fullName: "asc" }]
  });
  res.json({ contacts });
}));

app.patch("/api/contacts/:id/favorite", asyncRoute(async (req, res) => {
  const { favorite } = z.object({ favorite: z.boolean() }).parse(req.body);
  const contactId = String(req.params.id);
  const contact = await prisma.contact.update({
    where: { id: contactId, ownerId: req.auth!.user.id },
    data: { isFavorite: favorite }
  });
  res.json({ contact });
}));

app.get("/api/calls", asyncRoute(async (req, res) => {
  const calls = await prisma.call.findMany({
    where: { initiatedById: req.auth!.user.id },
    include: { participants: true },
    orderBy: { createdAt: "desc" },
    take: 50
  });
  res.json({ calls });
}));

app.post("/api/calls", asyncRoute(async (req, res) => {
  const data = z.object({
    contactId: z.string().optional(),
    contactName: z.string().trim().min(2),
    mood: z.enum(["FRIENDLY", "BUSINESS", "FAMILY", "EMERGENCY"]).default("FRIENDLY")
  }).parse(req.body);
  const contact = data.contactId
    ? await prisma.contact.findFirst({ where: { id: data.contactId, ownerId: req.auth!.user.id } })
    : null;
  const call = await prisma.call.create({
    data: {
      initiatedById: req.auth!.user.id,
      mood: data.mood,
      status: "ACTIVE",
      startedAt: new Date(),
      participants: {
        create: [
          { userId: req.auth!.user.id, displayName: req.auth!.user.fullName, role: "HOST", joinedAt: new Date() },
          { contactId: contact?.id, displayName: contact?.fullName ?? data.contactName, joinedAt: new Date() }
        ]
      }
    },
    include: { participants: true }
  });
  res.status(201).json({ call });
}));

app.patch("/api/calls/:id/end", asyncRoute(async (req, res) => {
  const { durationSeconds } = z.object({ durationSeconds: z.number().int().min(0) }).parse(req.body);
  const callId = String(req.params.id);
  const existing = await prisma.call.findFirst({
    where: { id: callId, initiatedById: req.auth!.user.id },
    include: { participants: true }
  });
  if (!existing) {
    res.status(404).json({ error: "Call not found." });
    return;
  }
  const otherName = existing.participants.find((p) => p.userId !== req.auth!.user.id)?.displayName ?? "your contact";
  const call = await prisma.call.update({
    where: { id: existing.id },
    data: {
      status: "COMPLETED",
      endedAt: new Date(),
      durationSeconds,
      summary: {
        upsert: {
          create: {
            status: "COMPLETE",
            overview: `You completed a ${Math.max(1, Math.round(durationSeconds / 60))} minute ${existing.mood.toLowerCase()} call with ${otherName}.`,
            meetingNotes: "MVP summary created when the call ended.",
            modelName: "voicepilot-mvp-summary"
          },
          update: { status: "COMPLETE" }
        }
      },
      insight: {
        upsert: {
          create: { userTalkPercent: 50, otherTalkPercent: 50, sentiment: "Not analyzed", keyTopic: "Voice call" },
          update: {}
        }
      }
    },
    include: { summary: { include: { actionItems: true, importantDates: true } }, insight: true }
  });
  res.json({ call });
}));

app.post("/api/calls/:id/reactions", asyncRoute(async (req, res) => {
  const { emoji } = z.object({ emoji: z.string().min(1).max(8) }).parse(req.body);
  const callId = String(req.params.id);
  const call = await prisma.call.findFirst({ where: { id: callId, initiatedById: req.auth!.user.id } });
  if (!call) {
    res.status(404).json({ error: "Call not found." });
    return;
  }
  const reaction = await prisma.callReaction.create({ data: { callId: call.id, userId: req.auth!.user.id, emoji } });
  res.status(201).json({ reaction });
}));

app.get("/api/summaries/latest", asyncRoute(async (req, res) => {
  const summary = await prisma.callSummary.findFirst({
    where: { call: { initiatedById: req.auth!.user.id } },
    include: { actionItems: true, importantDates: true, call: { include: { insight: true, participants: true } } },
    orderBy: { createdAt: "desc" }
  });
  res.json({ summary });
}));

app.get("/api/memories", asyncRoute(async (req, res) => {
  const memories = await prisma.callMemory.findMany({
    where: { userId: req.auth!.user.id },
    include: { bookmarks: true, call: { include: { participants: true } } },
    orderBy: { createdAt: "desc" }
  });
  res.json({ memories });
}));

app.get("/api/scheduled-calls", asyncRoute(async (req, res) => {
  const scheduled = await prisma.scheduledCall.findMany({
    where: { userId: req.auth!.user.id },
    orderBy: { scheduledFor: "asc" }
  });
  res.json({ scheduled });
}));

app.post("/api/scheduled-calls", asyncRoute(async (req, res) => {
  const data = z.object({
    contactName: z.string().trim().min(2),
    scheduledFor: z.coerce.date(),
    reminder: z.boolean().default(true),
    mood: z.enum(["FRIENDLY", "BUSINESS", "FAMILY", "EMERGENCY"]).default("FRIENDLY")
  }).parse(req.body);
  const scheduledCall = await prisma.scheduledCall.create({
    data: { userId: req.auth!.user.id, ...data }
  });
  res.status(201).json({ scheduledCall });
}));

app.get("/api/voice-status", asyncRoute(async (req, res) => {
  const voiceStatus = await prisma.voiceStatus.findFirst({
    where: { userId: req.auth!.user.id, active: true },
    orderBy: { createdAt: "desc" }
  });
  res.json({ voiceStatus });
}));

app.post("/api/voice-status", asyncRoute(async (req, res) => {
  const { transcript } = z.object({ transcript: z.string().trim().min(1).max(160) }).parse(req.body);
  const voiceStatus = await prisma.$transaction(async (tx) => {
    await tx.voiceStatus.updateMany({ where: { userId: req.auth!.user.id, active: true }, data: { active: false } });
    return tx.voiceStatus.create({ data: { userId: req.auth!.user.id, transcript, durationSeconds: 5 } });
  });
  res.status(201).json({ voiceStatus });
}));

app.patch("/api/settings", asyncRoute(async (req, res) => {
  const data = z.object({
    backgroundNoiseRemoval: z.boolean().optional(),
    spamDetectionEnabled: z.boolean().optional(),
    scamWarningsEnabled: z.boolean().optional(),
    unknownCallerScreening: z.boolean().optional()
  }).parse(req.body);
  const settings = await prisma.userSettings.upsert({
    where: { userId: req.auth!.user.id },
    create: { userId: req.auth!.user.id, ...data },
    update: data
  });
  res.json({ settings });
}));

app.get("/api/filters", asyncRoute(async (req, res) => {
  const events = await prisma.callFilterEvent.findMany({
    where: { userId: req.auth!.user.id },
    orderBy: { createdAt: "desc" }
  });
  res.json({ events });
}));

app.post("/api/calls/:id/emergency", asyncRoute(async (req, res) => {
  const data = z.object({ type: z.enum(["SHARE_LOCATION", "NOTIFY_CONTACTS", "CONTINUE_CALL"]) }).parse(req.body);
  const callId = String(req.params.id);
  const call = await prisma.call.findFirst({ where: { id: callId, initiatedById: req.auth!.user.id } });
  if (!call) {
    res.status(404).json({ error: "Call not found." });
    return;
  }
  const action = await prisma.emergencyAction.create({
    data: { callId: call.id, userId: req.auth!.user.id, type: data.type, status: "MOCKED" }
  });
  res.status(201).json({ action, message: "MVP action recorded; no emergency service was contacted." });
}));

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof z.ZodError) {
    res.status(400).json({ error: error.issues[0]?.message ?? "Invalid request.", details: error.issues });
    return;
  }
  if (typeof error === "object" && error && "code" in error && error.code === "P2025") {
    res.status(404).json({ error: "Record not found." });
    return;
  }
  console.error(error);
  res.status(500).json({ error: "Unexpected server error." });
});

export { app };
