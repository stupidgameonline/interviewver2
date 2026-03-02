import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import connectDB from "@/lib/db";
import Intern from "@/models/Intern";
import InterviewClient from "@/components/InterviewClient";
import { getSessionFromCookieStore } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function InterviewPage() {
  const cookieStore = cookies();
  let session = null;

  try {
    session = getSessionFromCookieStore(cookieStore);
  } catch {
    session = null;
  }

  if (!session) {
    redirect("/login");
  }

  if (session.role === "hr") {
    redirect("/hr/dashboard");
  }

  if (session.role !== "intern") {
    redirect("/login");
  }

  await connectDB();
  const intern = await Intern.findById(session.userId).lean();

  if (!intern) {
    redirect("/login");
  }

  const safeIntern = {
    id: String(intern._id),
    name: intern.name,
    email: intern.email,
    internId: intern.internId,
    credentialsActive: intern.credentialsActive,
    createdAt: intern.createdAt?.toISOString() || null,
    credentialExpiresAt: intern.credentialExpiresAt?.toISOString() || null,
    timerStartedAt: intern.timerStartedAt?.toISOString() || null,
    timerExpiresAt: intern.timerExpiresAt?.toISOString() || null,
    hasAccepted: intern.hasAccepted,
    submittedAt: intern.submittedAt?.toISOString() || null,
    isCompleted: intern.isCompleted,
    submission: intern.submission || {}
  };

  return <InterviewClient intern={safeIntern} />;
}
