function cleanText(value = "") {
  return String(value).trim();
}

function validHttpUrl(value) {
  if (!value) return false;

  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function normalizeList(values, expectedLength) {
  const source = Array.isArray(values) ? values : [];
  return Array.from({ length: expectedLength }, (_, idx) => cleanText(source[idx] || ""));
}

export function normalizeSubmission(payload = {}) {
  const optionalPlatform = ["instagram", "linkedin"].includes(payload.optionalPlatform)
    ? payload.optionalPlatform
    : "";

  return {
    posterConfirmed: Boolean(payload.posterConfirmed),
    facebookAccount1Link: cleanText(payload.facebookAccount1Link),
    facebookAccount2Link: cleanText(payload.facebookAccount2Link),
    instagramPage1Link: cleanText(payload.instagramPage1Link),
    instagramPage2Link: cleanText(payload.instagramPage2Link),
    quoraLinks: normalizeList(payload.quoraLinks, 4),
    redditLinks: normalizeList(payload.redditLinks, 4),
    facebookGroupLinks: normalizeList(payload.facebookGroupLinks, 10),
    optionalPromoLink: cleanText(payload.optionalPromoLink),
    optionalPlatform
  };
}

export function validateFinalSubmission(submission) {
  const errors = [];

  if (!submission.posterConfirmed) {
    errors.push("Poster confirmation is required.");
  }

  const requiredSingles = [
    ["facebookAccount1Link", "Facebook Account 1 link"],
    ["facebookAccount2Link", "Facebook Account 2 link"],
    ["instagramPage1Link", "Instagram Page 1 link"],
    ["instagramPage2Link", "Instagram Page 2 link"]
  ];

  for (const [field, label] of requiredSingles) {
    const value = submission[field];
    if (!value) {
      errors.push(`${label} is required.`);
      continue;
    }
    if (!validHttpUrl(value)) {
      errors.push(`${label} must be a valid URL.`);
    }
  }

  const arrayChecks = [
    ["quoraLinks", 4, "Quora"],
    ["redditLinks", 4, "Reddit"],
    ["facebookGroupLinks", 10, "Facebook Group"]
  ];

  for (const [field, expected, label] of arrayChecks) {
    const values = submission[field] || [];
    if (values.length !== expected) {
      errors.push(`${label} links are incomplete.`);
      continue;
    }

    values.forEach((value, idx) => {
      if (!value) {
        errors.push(`${label} link ${idx + 1} is required.`);
      } else if (!validHttpUrl(value)) {
        errors.push(`${label} link ${idx + 1} must be a valid URL.`);
      }
    });
  }

  if (submission.optionalPromoLink && !validHttpUrl(submission.optionalPromoLink)) {
    errors.push("Optional promo link must be a valid URL.");
  }

  if (submission.optionalPromoLink && !submission.optionalPlatform) {
    errors.push("Choose Instagram or LinkedIn for the optional promo link.");
  }

  if (!submission.optionalPromoLink && submission.optionalPlatform) {
    errors.push("Optional platform requires a promo link.");
  }

  return errors;
}
