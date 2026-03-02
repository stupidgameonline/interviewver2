"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/ToastProvider";

function emptySubmission() {
  return {
    posterConfirmed: false,
    facebookAccount1Link: "",
    facebookAccount2Link: "",
    instagramPage1Link: "",
    instagramPage2Link: "",
    quoraLinks: Array(4).fill(""),
    redditLinks: Array(4).fill(""),
    facebookGroupLinks: Array(10).fill(""),
    optionalPromoLink: "",
    optionalPlatform: ""
  };
}

function normalizeSubmission(submission = {}) {
  const base = emptySubmission();
  return {
    ...base,
    ...submission,
    quoraLinks: Array.from({ length: 4 }, (_, index) => submission.quoraLinks?.[index] || ""),
    redditLinks: Array.from({ length: 4 }, (_, index) => submission.redditLinks?.[index] || ""),
    facebookGroupLinks: Array.from(
      { length: 10 },
      (_, index) => submission.facebookGroupLinks?.[index] || ""
    )
  };
}

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString();
}

function formatCountdown(ms) {
  if (ms <= 0) return "00:00:00";
  const total = Math.floor(ms / 1000);
  const hours = String(Math.floor(total / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const seconds = String(total % 60).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

async function parseResponse(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function logoutTo(path) {
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } catch {
    // Ignore logout API failures and force navigation.
  }

  if (typeof window !== "undefined") {
    window.location.href = path;
  }
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        className="input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder || "https://..."}
        autoComplete="off"
      />
    </div>
  );
}

export default function InterviewClient({ intern }) {
  const { toast } = useToast();
  const [profile, setProfile] = useState(intern);
  const [submission, setSubmission] = useState(() => normalizeSubmission(intern.submission));
  const [isStarting, setIsStarting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAutosaving, setIsAutosaving] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [lastSavedAt, setLastSavedAt] = useState(null);

  const draftKey = useMemo(() => `interview-draft-${profile.internId}`, [profile.internId]);

  const credentialExpired = useMemo(() => {
    if (!profile.credentialExpiresAt) return false;
    return new Date(profile.credentialExpiresAt).getTime() <= now;
  }, [profile.credentialExpiresAt, now]);

  const timerExpired = useMemo(() => {
    if (!profile.timerExpiresAt) return false;
    return new Date(profile.timerExpiresAt).getTime() <= now;
  }, [profile.timerExpiresAt, now]);

  const timeRemaining = useMemo(() => {
    if (!profile.timerExpiresAt) return null;
    const remainingMs = new Date(profile.timerExpiresAt).getTime() - now;
    return formatCountdown(remainingMs);
  }, [profile.timerExpiresAt, now]);

  useEffect(() => {
    const tick = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const raw = window.localStorage.getItem(draftKey);
    if (!raw) return;

    try {
      const parsed = JSON.parse(raw);
      setSubmission((prev) => normalizeSubmission({ ...prev, ...parsed }));
      toast("Draft restored from your device.", "info");
    } catch {
      window.localStorage.removeItem(draftKey);
    }
  }, [draftKey, toast]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(draftKey, JSON.stringify(submission));
  }, [draftKey, submission]);

  const saveDraft = useCallback(
    async ({ silent } = { silent: false }) => {
      if (!profile.hasAccepted || profile.isCompleted || timerExpired || credentialExpired) {
        return;
      }

      setIsAutosaving(true);
      try {
        const response = await fetch("/api/intern/autosave", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ submission })
        });
        const data = await parseResponse(response);

        if (!response.ok) {
          if (!silent) toast(data?.message || "Autosave failed.", "error");
          return;
        }

        setLastSavedAt(data?.savedAt || new Date().toISOString());
        if (!silent) toast("Draft saved.", "success");
      } catch {
        if (!silent) toast("Autosave failed.", "error");
      } finally {
        setIsAutosaving(false);
      }
    },
    [
      credentialExpired,
      profile.hasAccepted,
      profile.isCompleted,
      submission,
      timerExpired,
      toast
    ]
  );

  useEffect(() => {
    if (!profile.hasAccepted || profile.isCompleted || timerExpired || credentialExpired) {
      return;
    }

    const interval = setInterval(() => {
      saveDraft({ silent: true });
    }, 15000);

    return () => clearInterval(interval);
  }, [credentialExpired, profile.hasAccepted, profile.isCompleted, saveDraft, timerExpired]);

  const setArrayField = (field, index, value) => {
    setSubmission((prev) => {
      const nextList = [...prev[field]];
      nextList[index] = value;
      return {
        ...prev,
        [field]: nextList
      };
    });
  };

  const startTimer = async () => {
    setIsStarting(true);
    try {
      const response = await fetch("/api/intern/start-timer", {
        method: "POST"
      });
      const data = await parseResponse(response);

      if (!response.ok) {
        toast(data?.message || "Unable to start timer.", "error");
        return;
      }

      setProfile((prev) => ({
        ...prev,
        hasAccepted: true,
        timerStartedAt: data.timerStartedAt,
        timerExpiresAt: data.timerExpiresAt
      }));
      toast("4-hour timer started. All the best!", "success");
    } catch {
      toast("Unable to start timer.", "error");
    } finally {
      setIsStarting(false);
    }
  };

  const submitFinal = async () => {
    if (!window.confirm("Submit final task? You can submit only once.")) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/intern/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ submission })
      });
      const data = await parseResponse(response);

      if (!response.ok) {
        const errorMessage = data?.errors?.[0] || data?.message || "Submission failed.";
        toast(errorMessage, "error");
        return;
      }

      setProfile((prev) => ({
        ...prev,
        isCompleted: true,
        submittedAt: data?.submittedAt,
        credentialsActive: false
      }));

      if (typeof window !== "undefined") {
        window.localStorage.removeItem(draftKey);
      }

      toast("Task submitted successfully.", "success");
    } catch {
      toast("Submission failed.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const accessClosed = (!profile.credentialsActive || credentialExpired || timerExpired) && !profile.isCompleted;

  if (profile.isCompleted) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 md:py-12">
        <section className="glass-card celebration overflow-hidden rounded-3xl p-6 text-center sm:p-10">
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
          <h1 className="relative text-3xl font-bold text-emerald-950 sm:text-4xl">Task Submitted 🎉</h1>
          <p className="relative mt-3 text-emerald-900/80">
            Great work, {profile.name}. Your submission was received on {formatDate(profile.submittedAt)}.
          </p>
          <button
            className="btn-secondary relative mt-6"
            onClick={() => logoutTo("/login")}
          >
            Log Out
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 md:py-10">
      <header className="glass-card mb-6 rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-700">Interview Task Dashboard</p>
            <h1 className="text-2xl font-bold text-emerald-950 sm:text-3xl">Welcome, {profile.name} 👋</h1>
            <p className="mt-1 text-sm text-emerald-900/70">
              Intern ID: <span className="font-semibold">{profile.internId}</span>
            </p>
          </div>
          <button className="btn-secondary" onClick={() => logoutTo("/login")}>
            Log Out
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-emerald-200 bg-white/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Credential Window</p>
            <p className="mt-1 text-sm text-emerald-900">Expires: {formatDate(profile.credentialExpiresAt)}</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-white/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">4-Hour Timer</p>
            <p
              className={`mt-1 text-lg font-bold text-emerald-900 ${
                timerExpired ? "countdown-critical" : ""
              }`}
            >
              {profile.timerExpiresAt ? timeRemaining : "Not started"}
            </p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-white/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Autosave</p>
            <p className="mt-1 text-sm text-emerald-900">
              {isAutosaving ? "Saving..." : lastSavedAt ? `Saved at ${formatDate(lastSavedAt)}` : "Waiting"}
            </p>
          </div>
        </div>
      </header>

      {accessClosed ? (
        <section className="glass-card rounded-3xl p-6 text-center sm:p-10">
          <h2 className="text-2xl font-bold text-rose-800">Access Closed</h2>
          <p className="mt-3 text-emerald-900/80">
            Your access window has closed. Please contact HR.
          </p>
        </section>
      ) : !profile.hasAccepted ? (
        <section className="glass-card rounded-3xl p-6 sm:p-10">
          <h2 className="text-2xl font-bold text-emerald-950">Are you ready?</h2>
          <p className="mt-3 text-emerald-900/80">
            Once you click start, your 4-hour timer begins and cannot be paused.
          </p>
          <button
            className="btn-primary mt-6 animate-pulseSoft"
            disabled={isStarting}
            onClick={startTimer}
          >
            {isStarting ? "Starting..." : "Yes, start my 4-hour timer"}
          </button>
        </section>
      ) : (
        <section className="glass-card rounded-3xl p-5 sm:p-8">
          <h2 className="text-2xl font-bold text-emerald-950">Final Task Submission</h2>
          <p className="mt-2 text-sm text-emerald-900/75">
            Fill all required links, save draft, then submit once.
          </p>

          <div className="mt-6 grid gap-5">
            <label className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-white/70 p-4">
              <input
                type="checkbox"
                checked={submission.posterConfirmed}
                onChange={(event) =>
                  setSubmission((prev) => ({ ...prev, posterConfirmed: event.target.checked }))
                }
                className="mt-1 h-4 w-4 accent-emerald-700"
              />
              <span className="text-sm text-emerald-900">
                I have completed and reviewed the poster task. (Required)
              </span>
            </label>

            <Field
              label="Facebook Account 1 Link"
              value={submission.facebookAccount1Link}
              onChange={(value) => setSubmission((prev) => ({ ...prev, facebookAccount1Link: value }))}
            />
            <Field
              label="Facebook Account 2 Link"
              value={submission.facebookAccount2Link}
              onChange={(value) => setSubmission((prev) => ({ ...prev, facebookAccount2Link: value }))}
            />
            <Field
              label="Instagram Page 1 Link"
              value={submission.instagramPage1Link}
              onChange={(value) => setSubmission((prev) => ({ ...prev, instagramPage1Link: value }))}
            />
            <Field
              label="Instagram Page 2 Link"
              value={submission.instagramPage2Link}
              onChange={(value) => setSubmission((prev) => ({ ...prev, instagramPage2Link: value }))}
            />

            <div className="rounded-2xl border border-emerald-200 bg-white/65 p-4">
              <p className="mb-3 text-sm font-semibold text-emerald-900">Quora Links (4 required)</p>
              <div className="grid gap-3">
                {submission.quoraLinks.map((value, index) => (
                  <Field
                    key={`quora-${index}`}
                    label={`Quora Link ${index + 1}`}
                    value={value}
                    onChange={(next) => setArrayField("quoraLinks", index, next)}
                  />
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-white/65 p-4">
              <p className="mb-3 text-sm font-semibold text-emerald-900">Reddit Links (4 required)</p>
              <div className="grid gap-3">
                {submission.redditLinks.map((value, index) => (
                  <Field
                    key={`reddit-${index}`}
                    label={`Reddit Link ${index + 1}`}
                    value={value}
                    onChange={(next) => setArrayField("redditLinks", index, next)}
                  />
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-white/65 p-4">
              <p className="mb-3 text-sm font-semibold text-emerald-900">
                Facebook Group Links (10 required)
              </p>
              <div className="grid gap-3">
                {submission.facebookGroupLinks.map((value, index) => (
                  <Field
                    key={`group-${index}`}
                    label={`Facebook Group Link ${index + 1}`}
                    value={value}
                    onChange={(next) => setArrayField("facebookGroupLinks", index, next)}
                  />
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-white/65 p-4">
              <p className="text-sm font-semibold text-emerald-900">Optional Promo Task</p>
              <p className="mt-1 text-xs text-emerald-800/80">
                If you choose to promote, use this message: check out https://interviewtask.online
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field
                  label="Optional Promo Link"
                  value={submission.optionalPromoLink}
                  onChange={(value) => setSubmission((prev) => ({ ...prev, optionalPromoLink: value }))}
                />
                <div>
                  <label className="label">Optional Platform</label>
                  <select
                    className="input"
                    value={submission.optionalPlatform}
                    onChange={(event) =>
                      setSubmission((prev) => ({ ...prev, optionalPlatform: event.target.value }))
                    }
                  >
                    <option value="">Select platform</option>
                    <option value="instagram">Instagram</option>
                    <option value="linkedin">LinkedIn</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => saveDraft({ silent: false })}
            >
              {isAutosaving ? "Saving..." : "Save Draft"}
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={submitFinal}
              disabled={isSubmitting || timerExpired || credentialExpired}
            >
              {isSubmitting ? "Submitting..." : "Submit Final Task"}
            </button>
          </div>
        </section>
      )}
    </main>
  );
}
