import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/session";

export async function requireRole(request, role) {
  let session = null;

  try {
    session = getSessionFromRequest(request);
  } catch {
    session = null;
  }

  if (!session || session.role !== role) {
    return {
      session: null,
      response: NextResponse.json(
        {
          success: false,
          message: "Unauthorized"
        },
        { status: 401 }
      )
    };
  }

  return {
    session,
    response: null
  };
}
