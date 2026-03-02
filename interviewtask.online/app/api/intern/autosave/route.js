import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Intern from "@/models/Intern";
import { requireRole } from "@/lib/apiAuth";
import { normalizeSubmission } from "@/lib/submission";
import { getClientIp, rateLimit, tooManyRequestsResponse } from "@/lib/rateLimit";

export async function POST(request) {
  const { session, response } = await requireRole(request, "intern");
  if (response) return response;

  const ip = getClientIp(request);
  const allowed = rateLimit({ key: `intern:autosave:${ip}`, limit: 60, windowMs: 60_000 });
  if (!allowed.ok) return tooManyRequestsResponse(allowed.resetAt);

  try {
    const body = await request.json();
    const draft = normalizeSubmission(body?.submission || {});

    await connectDB();

    const intern = await Intern.findById(session.userId);

    if (!intern) {
      return NextResponse.json(
        { success: false, message: "Intern profile not found." },
        { status: 404 }
      );
    }

    const now = new Date();
    if (intern.isCompleted) {
      return NextResponse.json(
        { success: false, message: "Submission already completed." },
        { status: 400 }
      );
    }

    if (!intern.hasAccepted || !intern.timerStartedAt || !intern.timerExpiresAt) {
      return NextResponse.json(
        { success: false, message: "Please accept and start your timer first." },
        { status: 403 }
      );
    }

    if (!intern.credentialsActive || (intern.credentialExpiresAt && intern.credentialExpiresAt <= now)) {
      intern.credentialsActive = false;
      await intern.save();
      return NextResponse.json(
        { success: false, message: "Your access window has closed. Please contact HR." },
        { status: 403 }
      );
    }

    if (intern.timerExpiresAt <= now) {
      intern.credentialsActive = false;
      await intern.save();
      return NextResponse.json(
        { success: false, message: "Your 4-hour timer has ended." },
        { status: 403 }
      );
    }

    const currentSubmission =
      typeof intern.submission?.toObject === "function"
        ? intern.submission.toObject()
        : intern.submission || {};

    intern.submission = {
      ...currentSubmission,
      ...draft
    };

    await intern.save();

    return NextResponse.json({
      success: true,
      savedAt: new Date().toISOString()
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Autosave failed." },
      { status: 500 }
    );
  }
}
