import connectDB from "@/lib/db";
import Intern from "@/models/Intern";

const HR_EMAIL = process.env.HR_EMAIL || "hrinterviewtask@1234";
const HR_PASSWORD = process.env.HR_PASSWORD || "hrinterviewtask@7392";

export async function authenticateHr({ email, password }) {
  const normalizedEmail = String(email || "").trim();

  if (normalizedEmail === HR_EMAIL && password === HR_PASSWORD) {
    return {
      ok: true,
      user: {
        userId: "hr",
        role: "hr",
        name: "HR Admin",
        email: normalizedEmail,
        internId: null
      }
    };
  }

  return {
    ok: false,
    status: 401,
    code: "INVALID_CREDENTIALS",
    message: "Invalid HR email or password."
  };
}

export async function authenticateIntern({ internId, password }) {
  const normalizedInternId = String(internId || "").trim();

  if (!normalizedInternId || !password) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid intern ID or password."
    };
  }

  await connectDB();

  const intern = await Intern.findOne({ internId: normalizedInternId });

  if (!intern || intern.password !== password) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_CREDENTIALS",
      message: "Invalid intern ID or password."
    };
  }

  const now = new Date();
  const isExpired =
    !intern.credentialsActive ||
    (intern.credentialExpiresAt && new Date(intern.credentialExpiresAt) <= now) ||
    (intern.timerExpiresAt && new Date(intern.timerExpiresAt) <= now && !intern.isCompleted);

  if (isExpired) {
    if (intern.credentialsActive) {
      intern.credentialsActive = false;
      await intern.save();
    }

    return {
      ok: false,
      status: 403,
      code: "ACCESS_EXPIRED",
      message: "Your access window has closed. Please contact HR."
    };
  }

  return {
    ok: true,
    user: {
      userId: String(intern._id),
      role: "intern",
      name: intern.name,
      email: intern.email,
      internId: intern.internId
    }
  };
}
