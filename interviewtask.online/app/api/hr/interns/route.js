import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Intern from "@/models/Intern";
import { requireRole } from "@/lib/apiAuth";
import { buildCredentialCopyText } from "@/lib/credentials";
import { getClientIp, rateLimit, tooManyRequestsResponse } from "@/lib/rateLimit";

export async function GET(request) {
  const { response } = await requireRole(request, "hr");
  if (response) return response;

  const ip = getClientIp(request);
  const allowed = rateLimit({ key: `hr:interns:${ip}`, limit: 90, windowMs: 60_000 });
  if (!allowed.ok) return tooManyRequestsResponse(allowed.resetAt);

  try {
    await connectDB();

    const interns = await Intern.find({})
      .sort({ createdAt: -1 })
      .lean();

    const rows = interns.map((intern) => ({
      id: String(intern._id),
      name: intern.name,
      email: intern.email,
      phone: intern.phone,
      internId: intern.internId,
      password: intern.password,
      credentialsActive: intern.credentialsActive,
      createdAt: intern.createdAt,
      credentialExpiresAt: intern.credentialExpiresAt,
      timerStartedAt: intern.timerStartedAt,
      timerExpiresAt: intern.timerExpiresAt,
      hasAccepted: intern.hasAccepted,
      submittedAt: intern.submittedAt,
      isCompleted: intern.isCompleted,
      credentialText: buildCredentialCopyText({
        internId: intern.internId,
        password: intern.password
      })
    }));

    return NextResponse.json({ success: true, interns: rows });
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to fetch interns." },
      { status: 500 }
    );
  }
}
