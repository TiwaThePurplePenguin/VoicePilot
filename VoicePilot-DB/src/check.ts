import { prisma } from "./client";

async function main() {
  const [users, contacts, calls, schedules, memories, summaries] = await Promise.all([
    prisma.user.count(),
    prisma.contact.count(),
    prisma.call.count(),
    prisma.scheduledCall.count(),
    prisma.callMemory.count(),
    prisma.callSummary.count()
  ]);

  const demo = await prisma.user.findUnique({
    where: { email: "demo@voicepilot.com" },
    include: {
      settings: true,
      ownedContacts: { orderBy: { fullName: "asc" } },
      scheduledCalls: { orderBy: { scheduledFor: "asc" } },
      memories: {
        include: { bookmarks: true, call: { include: { summary: true } } }
      }
    }
  });

  if (!demo) throw new Error("Seed check failed: demo user is missing.");
  if (!demo.settings) throw new Error("Seed check failed: demo settings are missing.");
  if (demo.ownedContacts.length < 3) throw new Error("Seed check failed: expected contacts.");
  if (demo.memories.length < 1) throw new Error("Seed check failed: expected call memories.");

  console.log(JSON.stringify({
    status: "ok",
    counts: { users, contacts, calls, schedules, memories, summaries },
    demoUser: {
      email: demo.email,
      verified: Boolean(demo.emailVerifiedAt),
      favoriteContacts: demo.ownedContacts.filter((contact) => contact.isFavorite).length,
      upcomingCalls: demo.scheduledCalls.length,
      savedMemories: demo.memories.length
    }
  }, null, 2));
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
