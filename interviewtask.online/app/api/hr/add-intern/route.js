import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Intern from "@/models/Intern";
import { requireRole } from "@/lib/apiAuth";
import {
  buildCredentialCopyText,
  buildInternId,
  buildInternPassword,
  normalizeFirstName
} from "@/lib/credentials";
import { getClientIp, rateLimit, tooManyRequestsResponse } from "@/lib/rateLimit";

async function generateUniqueInternId(firstName) {
  for (let i = 0; i < 20; i += 1) {
    const candidate = buildInternId(firstName);
    const exists = await Intern.exists({ internId: candidate });
    if (!exists) return candidate;
  }

  throw new Error("Unable to generate unique intern ID. Please retry.");
}

export async function POST(request) {
  const { response } = await requireRole(request, "hr");
  if (response) return response;

  const ip = getClientIp(request);
  const allowed = rateLimit({ key: `hr:add-intern:${ip}`, limit: 25, windowMs: 60_000 });
  if (!allowed.ok) return tooManyRequestsResponse(allowed.resetAt);

  try {
    const body = await request.json();
    const name = body?.name?.trim();
    const email = body?.email?.trim();
    const phone = body?.phone?.trim();

    if (!name || !email || !phone) {
      return NextResponse.json(
        { success: false, message: "Name, email, and phone are required." },
        { status: 400 }
      );
    }

    await connectDB();

    const firstName = normalizeFirstName(name);
    const internId = await generateUniqueInternId(firstName);
    const password = buildInternPassword(firstName);

    const createdAt = new Date();
    const credentialExpiresAt = new Date(createdAt.getTime() + 72 * 60 * 60 * 1000);

    const intern = await Intern.create({
      name,
      email,
      phone,
      internId,
      password,
      createdAt,
      credentialExpiresAt
    });

    const credentialText = buildCredentialCopyText({ internId, password });

    return NextResponse.json({
      success: true,
      intern: {
        id: String(intern._id),
        name: intern.name,
        email: intern.email,
        phone: intern.phone,
        internId: intern.internId,
        password: intern.password,
        credentialExpiresAt: intern.credentialExpiresAt,
        credentialsActive: intern.credentialsActive,
        credentialText
      }
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Failed to add intern."
      },
      { status: 500 }
    );
  }
}
