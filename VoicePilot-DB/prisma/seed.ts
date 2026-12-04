import { createHash } from "node:crypto";
import { prisma } from "../src/client";

const hash = (value: string) => createHash("sha256").update(value).digest("hex");

async function clearDatabase() {
  await prisma.$transaction([
    prisma.voiceBookmark.deleteMany(),
    prisma.actionItem.deleteMany(),
    prisma.importantDate.deleteMany(),
    prisma.callSummary.deleteMany(),
    prisma.callInsight.deleteMany(),
    prisma.voiceMoment.deleteMany(),
    prisma.callMemory.deleteMany(),
    prisma.callReaction.deleteMany(),
    prisma.callParticipant.deleteMany(),
    prisma.translationSession.deleteMany(),
    prisma.callFilterEvent.deleteMany(),
    prisma.emergencyAction.deleteMany(),
    prisma.whiteboardSnapshot.deleteMany(),
    prisma.walkieTalkieSession.deleteMany(),
    prisma.call.deleteMany(),
    prisma.scheduledCall.deleteMany(),
    prisma.voiceStatus.deleteMany(),
    prisma.contact.deleteMany(),
    prisma.device.deleteMany(),
    prisma.userSettings.deleteMany(),
    prisma.aiPhoneNumber.deleteMany(),
    prisma.session.deleteMany(),
    prisma.verificationToken.deleteMany(),
    prisma.authAccount.deleteMany(),
    prisma.user.deleteMany()
  ]);
}

async function main() {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0 && process.env.FORCE_SEED_RESET !== "true") {
    console.log("Seed skipped because users already exist. Set FORCE_SEED_RESET=true only when you intend to replace development data.");
    return;
  }
  await clearDatabase();

  const demo = await prisma.user.create({
    data: {
      fullName: "Demo User",
      email: "demo@voicepilot.com",
      phone: "+16135551234",
      passwordHash: `demo-sha256:${hash("VoicePilot1!")}`,
      emailVerifiedAt: new Date("2026-07-01T14:00:00.000Z"),
      phoneVerifiedAt: new Date("2026-07-01T14:05:00.000Z"),
      availability: "AVAILABLE",
      voiceIntroText: "Hi! Thanks for calling. I'm currently available.",
      authAccounts: {
        create: [
          { provider: "EMAIL", providerAccountId: "demo@voicepilot.com" },
          { provider: "PHONE", providerAccountId: "+16135551234" }
        ]
      },
      settings: {
        create: {
          backgroundNoiseRemoval: true,
          spamDetectionEnabled: true,
          scamWarningsEnabled: true,
          unknownCallerScreening: true,
          defaultSourceLanguage: "en",
          defaultTargetLanguage: "fr"
        }
      },
      aiPhoneNumber: {
        create: {
          phoneNumber: "+16135551234",
          assistantName: "VoicePilot AI",
          enabled: false,
          comingSoon: true
        }
      },
      voiceStatuses: {
        create: { transcript: "Busy until 5 PM.", durationSeconds: 5, active: true }
      }
    }
  });

  const contacts = await Promise.all([
    prisma.contact.create({ data: { ownerId: demo.id, fullName: "Royal Tiwa", phone: "+16135550101", email: "royal@example.com", color: "#4E7AC7", isFavorite: true } }),
    prisma.contact.create({ data: { ownerId: demo.id, fullName: "Mom", phone: "+16135550102", color: "#8B5FBF", isFavorite: true, isEmergency: true } }),
    prisma.contact.create({ data: { ownerId: demo.id, fullName: "David Chen", phone: "+16135550103", email: "david@example.com", color: "#2E9D76", isFavorite: false } }),
    prisma.contact.create({ data: { ownerId: demo.id, fullName: "Amina Yusuf", phone: "+16135550104", email: "amina@example.com", color: "#D78A35", isFavorite: false } })
  ]);
  const [royal, mom, david] = contacts;

  await prisma.scheduledCall.createMany({
    data: [
      { userId: demo.id, contactId: david.id, contactName: david.fullName, scheduledFor: new Date("2026-07-15T19:00:00.000Z"), reminderAt: new Date("2026-07-15T18:45:00.000Z"), mood: "BUSINESS", note: "Review revised proposal" },
      { userId: demo.id, contactId: royal.id, contactName: royal.fullName, scheduledFor: new Date("2026-07-17T15:30:00.000Z"), reminderAt: new Date("2026-07-17T15:15:00.000Z"), mood: "FRIENDLY" }
    ]
  });

  const projectCall = await prisma.call.create({
    data: {
      initiatedById: demo.id,
      mood: "BUSINESS",
      status: "COMPLETED",
      startedAt: new Date("2026-07-10T18:00:00.000Z"),
      endedAt: new Date("2026-07-10T18:18:00.000Z"),
      durationSeconds: 1080,
      participants: {
        create: [
          { userId: demo.id, displayName: demo.fullName, role: "HOST", joinedAt: new Date("2026-07-10T18:00:00.000Z"), leftAt: new Date("2026-07-10T18:18:00.000Z") },
          { contactId: royal.id, displayName: royal.fullName, role: "PARTICIPANT", joinedAt: new Date("2026-07-10T18:00:03.000Z"), leftAt: new Date("2026-07-10T18:18:00.000Z") }
        ]
      },
      reactions: { create: [{ userId: demo.id, emoji: "👍" }, { userId: demo.id, emoji: "👏" }] },
      summary: {
        create: {
          status: "COMPLETE",
          overview: "You discussed the project proposal, confirmed the working budget, and agreed on the next meeting.",
          meetingNotes: "Proposal needs a revised timeline. Royal will review pricing.",
          modelName: "mock-summary-v1",
          actionItems: {
            create: [
              { text: "Meet Friday at 3 PM", dueAt: new Date("2026-07-17T19:00:00.000Z") },
              { text: "Confirm the $450 budget", assignee: "Royal Tiwa" },
              { text: "Send proposal tomorrow", dueAt: new Date("2026-07-11T21:00:00.000Z"), assignee: "Demo User" }
            ]
          },
          importantDates: { create: [{ label: "Follow-up meeting", occursAt: new Date("2026-07-17T19:00:00.000Z") }] }
        }
      },
      insight: {
        create: { userTalkPercent: 54, otherTalkPercent: 46, sentiment: "Positive and focused", keyTopic: "Project budget", wordsPerMinute: 132 }
      },
      translations: {
        create: { userId: demo.id, sourceLanguage: "en", targetLanguage: "fr", status: "NOT_STARTED" }
      },
      whiteboard: { create: { strokesJson: "[]" } }
    }
  });

  await prisma.callMemory.create({
    data: {
      userId: demo.id,
      callId: projectCall.id,
      title: "Project launch planning",
      topic: "Work",
      summaryText: "Finalized launch responsibilities and Friday deadline.",
      isFavorite: true,
      bookmarks: { create: [{ offsetSeconds: 272, label: "Budget decision" }] }
    }
  });
  await prisma.voiceMoment.create({ data: { callId: projectCall.id, title: "Budget agreement", startOffsetSecs: 250, durationSecs: 30, transcript: "The initial working budget is four hundred and fifty dollars." } });

  const familyCall = await prisma.call.create({
    data: {
      initiatedById: demo.id,
      mood: "FAMILY",
      status: "COMPLETED",
      startedAt: new Date("2026-07-07T16:10:00.000Z"),
      endedAt: new Date("2026-07-07T16:22:24.000Z"),
      durationSeconds: 744,
      participants: { create: [{ userId: demo.id, displayName: demo.fullName, role: "HOST" }, { contactId: mom.id, displayName: mom.fullName }] },
      summary: { create: { status: "COMPLETE", overview: "Planned dinner on Saturday and a park visit Sunday morning.", modelName: "mock-summary-v1" } }
    }
  });
  await prisma.callMemory.create({ data: { userId: demo.id, callId: familyCall.id, title: "Family weekend plans", topic: "Family", summaryText: "Dinner on Saturday and park visit Sunday morning." } });

  await prisma.callFilterEvent.create({
    data: {
      userId: demo.id,
      callerNumber: "+16135550999",
      callerName: "Unknown caller",
      type: "SCAM",
      confidence: 0.91,
      warningText: "Caller requested urgent payment.",
      decision: "WARNED"
    }
  });

  console.log(`Seeded VoicePilot data for ${demo.email}.`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
