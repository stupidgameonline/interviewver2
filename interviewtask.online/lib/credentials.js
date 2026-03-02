export function normalizeFirstName(name = "") {
  const first = name.trim().split(/\s+/)[0] || "intern";
  const cleaned = first.toLowerCase().replace(/[^a-z0-9]/g, "");
  return cleaned || "intern";
}

export function randomDigits(length) {
  let result = "";
  for (let i = 0; i < length; i += 1) {
    result += Math.floor(Math.random() * 10);
  }
  return result;
}

export function buildInternId(firstName) {
  return `IT_${firstName}${randomDigits(4)}`;
}

export function buildInternPassword(firstName) {
  return `${firstName}@${randomDigits(6)}`;
}

export function buildCredentialCopyText({ internId, password }) {
  return [
    "Your Interview Task Portal Login",
    `ID: ${internId}`,
    `Password: ${password}`,
    "Login at: https://interviewtask.online/login",
    "Valid for: 72 hours from now"
  ].join("\n");
}
