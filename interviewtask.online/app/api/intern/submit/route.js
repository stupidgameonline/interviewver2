import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Intern from "@/models/Intern";
import { requireRole } from "@/lib/apiAuth";
import { normalizeSubmission, validateFinalSubmission } from "@/lib/submission";
import { getClientIp, rateLimit, tooManyRequestsResponse } from "@/lib/rateLimit";

export async function POST(request) {
  const { session, response } = await requireRole(request, "intern");
  if (response) return response;

  const ip = getClientIp(request);
  const allowed = rateLimit({ key: `intern:submit:${ip}`, limit: 8, windowMs: 60_000 });
  if (!allowed.ok) return tooManyRequestsResponse(allowed.resetAt);

  try {
    const body = await request.json();
    const submission = normalizeSubmission(body?.submission || {});
    const errors = validateFinalSubmission(submission);

    if (errors.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed.",
          errors
        },
        { status: 400 }
      );
    }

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
        { success: false, message: "Please start the 4-hour timer first." },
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

    if (intern.credentialExpiresAt <= now || !intern.credentialsActive) {
      intern.credentialsActive = false;
      await intern.save();
      return NextResponse.json(
        { success: false, message: "Your access window has closed. Please contact HR." },
        { status: 403 }
      );
    }

    intern.submission = submission;
    intern.submittedAt = now;
    intern.isCompleted = true;
    intern.credentialsActive = false;

    await intern.save();

    return NextResponse.json({
      success: true,
      submittedAt: now.toISOString()
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Could not submit your task." },
      { status: 500 }
    );
  }
}
