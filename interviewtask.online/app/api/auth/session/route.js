import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/session";

export async function GET(request) {
  let session = null;

  try {
    session = getSessionFromRequest(request);
  } catch {
    session = null;
  }

  if (!session) {
    return NextResponse.json({
      authenticated: false,
      user: null
    });
  }

  return NextResponse.json({
    authenticated: true,
    user: session
  });
}
