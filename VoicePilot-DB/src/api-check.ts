import "dotenv/config";
import { app } from "./app";
import { prisma } from "./client";

async function request(baseUrl: string, path: string, options?: RequestInit) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { "content-type": "application/json", ...(options?.headers ?? {}) }
  });
  const body = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(`${options?.method ?? "GET"} ${path}: ${response.status} ${JSON.stringify(body)}`);
  return body;
}

async function main() {
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", () => resolve()));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("API test server did not start.");
  const baseUrl = `http://127.0.0.1:${address.port}`;
  let createdUserId: string | null = null;

  try {
    const health = await request(baseUrl, "/health");
    const login = await request(baseUrl, "/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: "demo@voicepilot.com", password: "VoicePilot1!" })
    });
    const headers = { authorization: `Bearer ${login.token}` };
    const [home, contacts, calls, memories, summary] = await Promise.all([
      request(baseUrl, "/api/home", { headers }),
      request(baseUrl, "/api/contacts", { headers }),
      request(baseUrl, "/api/calls", { headers }),
      request(baseUrl, "/api/memories", { headers }),
      request(baseUrl, "/api/summaries/latest", { headers })
    ]);
    const scheduled = await request(baseUrl, "/api/scheduled-calls", {
      method: "POST",
      headers,
      body: JSON.stringify({
        contactName: "API Check",
        scheduledFor: new Date(Date.now() + 86_400_000).toISOString(),
        reminder: true,
        mood: "BUSINESS"
      })
    });
    await prisma.scheduledCall.delete({ where: { id: scheduled.scheduledCall.id } });

    const suffix = String(Date.now()).slice(-7);
    const signup = await request(baseUrl, "/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({
        fullName: "API Check User",
        email: `api-check-${suffix}@voicepilot.test`,
        phone: `+1613${suffix}`,
        password: "VoicePilot2!"
      })
    });
    createdUserId = signup.user.id;
    const signupHeaders = { authorization: `Bearer ${signup.token}` };
    const verified = await request(baseUrl, "/api/auth/verify-email", {
      method: "POST",
      headers: signupHeaders,
      body: JSON.stringify({ code: "123456" })
    });
    await request(baseUrl, "/api/auth/phone/request", {
      method: "POST",
      body: JSON.stringify({ phone: signup.user.phone })
    });
    const phoneLogin = await request(baseUrl, "/api/auth/phone/verify", {
      method: "POST",
      body: JSON.stringify({ phone: signup.user.phone, code: "123456" })
    });

    console.log(JSON.stringify({
      status: "ok",
      health,
      authenticatedUser: login.user.email,
      counts: {
        favorites: home.favorites.length,
        contacts: contacts.contacts.length,
        calls: calls.calls.length,
        memories: memories.memories.length
      },
      latestSummary: Boolean(summary.summary),
      signupVerified: verified.user.verified,
      phoneLoginUser: phoneLogin.user.email
    }, null, 2));
  } finally {
    if (createdUserId) await prisma.user.delete({ where: { id: createdUserId } });
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
