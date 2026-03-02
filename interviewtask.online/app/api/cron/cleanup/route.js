import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Intern from "@/models/Intern";
import { getClientIp, rateLimit, tooManyRequestsResponse } from "@/lib/rateLimit";

export async function GET(request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = request.headers.get("authorization") || "";
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }
  }

  const ip = getClientIp(request);
  const allowed = rateLimit({ key: `cron:cleanup:${ip}`, limit: 20, windowMs: 60_000 });
  if (!allowed.ok) return tooManyRequestsResponse(allowed.resetAt);

  try {
    await connectDB();
    const now = new Date();

    const result = await Intern.updateMany(
      {
        credentialsActive: true,
        $or: [
          { credentialExpiresAt: { $lte: now } },
          { timerExpiresAt: { $ne: null, $lte: now } }
        ]
      },
      {
        $set: {
          credentialsActive: false
        }
      }
    );

    return NextResponse.json({
      success: true,
      cleanedCount: result.modifiedCount,
      ranAt: now.toISOString()
    });
  } catch {
    return NextResponse.json(
      { success: false, message: "Cleanup failed." },
      { status: 500 }
    );
  }
}
