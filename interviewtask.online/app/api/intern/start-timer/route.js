import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Intern from "@/models/Intern";
import { requireRole } from "@/lib/apiAuth";
import { getClientIp, rateLimit, tooManyRequestsResponse } from "@/lib/rateLimit";

export async function POST(request) {
  const { session, response } = await requireRole(request, "intern");
  if (response) return response;

  const ip = getClientIp(request);
  const allowed = rateLimit({ key: `intern:start:${ip}`, limit: 20, windowMs: 60_000 });
  if (!allowed.ok) return tooManyRequestsResponse(allowed.resetAt);

  try {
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

    if (!intern.credentialsActive || (intern.credentialExpiresAt && intern.credentialExpiresAt <= now)) {
      intern.credentialsActive = false;
      await intern.save();
      return NextResponse.json(
        { success: false, message: "Your access window has closed. Please contact HR." },
        { status: 403 }
      );
    }

    if (intern.timerExpiresAt && intern.timerExpiresAt <= now) {
      intern.credentialsActive = false;
      await intern.save();
      return NextResponse.json(
        { success: false, message: "Your 4-hour timer has ended." },
        { status: 403 }
      );
    }

    if (intern.hasAccepted && intern.timerStartedAt && intern.timerExpiresAt) {
      return NextResponse.json({
        success: true,
        timerStartedAt: intern.timerStartedAt,
        timerExpiresAt: intern.timerExpiresAt,
        hasAccepted: intern.hasAccepted
      });
    }

    const timerStartedAt = now;
    const timerExpiresAt = new Date(now.getTime() + 4 * 60 * 60 * 1000);

    intern.hasAccepted = true;
    intern.timerStartedAt = timerStartedAt;
    intern.timerExpiresAt = timerExpiresAt;

    await intern.save();

    return NextResponse.json({
      success: true,
      timerStartedAt,
      timerExpiresAt,
      hasAccepted: true
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Could not start timer." },
      { status: 500 }
    );
  }
}
