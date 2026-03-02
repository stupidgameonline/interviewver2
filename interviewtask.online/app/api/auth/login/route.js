import { NextResponse } from "next/server";
import { authenticateHr, authenticateIntern } from "@/lib/auth";
import { setSessionCookie } from "@/lib/session";
import { getClientIp, rateLimit, tooManyRequestsResponse } from "@/lib/rateLimit";

export async function POST(request) {
  const ip = getClientIp(request);
  const allowed = rateLimit({ key: `auth:login:${ip}`, limit: 20, windowMs: 60_000 });
  if (!allowed.ok) return tooManyRequestsResponse(allowed.resetAt);

  try {
    const body = await request.json();
    const role = String(body?.role || "").trim();

    if (!["hr", "intern"].includes(role)) {
      return NextResponse.json(
        { success: false, message: "Invalid role." },
        { status: 400 }
      );
    }

    const result =
      role === "hr"
        ? await authenticateHr({
            email: body?.email,
            password: body?.password
          })
        : await authenticateIntern({
            internId: body?.internId,
            password: body?.password
          });

    if (!result.ok) {
      return NextResponse.json(
        {
          success: false,
          code: result.code,
          message: result.message
        },
        { status: result.status || 401 }
      );
    }

    const response = NextResponse.json({
      success: true,
      user: result.user
    });

    setSessionCookie(response, result.user);

    return response;
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Login failed. Please try again."
      },
      { status: 500 }
    );
  }
}
