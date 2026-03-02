"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/ToastProvider";

const initialForm = {
  name: "",
  email: "",
  phone: ""
};

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString();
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

function StatusPill({ intern }) {
  const now = Date.now();
  const credentialExpired = intern.credentialExpiresAt
    ? new Date(intern.credentialExpiresAt).getTime() <= now
    : false;
  const timerExpired = intern.timerExpiresAt ? new Date(intern.timerExpiresAt).getTime() <= now : false;

  let label = "Not Started";
  let color = "bg-slate-100 text-slate-700";

  if (intern.isCompleted) {
    label = "Completed";
    color = "bg-emerald-100 text-emerald-800";
  } else if (intern.hasAccepted) {
    label = timerExpired ? "Timer Expired" : "In Progress";
    color = timerExpired ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-800";
  } else if (credentialExpired || !intern.credentialsActive) {
    label = "Access Closed";
    color = "bg-rose-100 text-rose-700";
  }

  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>{label}</span>;
}

export default function HrDashboardClient() {
  const { toast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [interns, setInterns] = useState([]);
  const [loadingInterns, setLoadingInterns] = useState(true);
  const [latestCredential, setLatestCredential] = useState(null);

  const totalStats = useMemo(() => {
    const total = interns.length;
    const completed = interns.filter((entry) => entry.isCompleted).length;
    const active = interns.filter((entry) => entry.credentialsActive).length;
    return { total, completed, active };
  }, [interns]);

  const loadInterns = useCallback(async () => {
    setLoadingInterns(true);
    try {
      const response = await fetch("/api/hr/interns", { cache: "no-store" });
      const data = await parseResponse(response);
      if (!response.ok) {
        toast(data?.message || "Failed to load interns.", "error");
        return;
      }
      setInterns(data?.interns || []);
    } catch {
      toast("Failed to load interns.", "error");
    } finally {
      setLoadingInterns(false);
    }
  }, [toast]);

  useEffect(() => {
    loadInterns();
  }, [loadInterns]);

  const addIntern = async (event) => {
    event.preventDefault();

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/hr/add-intern", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(form)
      });
      const data = await parseResponse(response);

      if (!response.ok) {
        toast(data?.message || "Failed to add intern.", "error");
        return;
      }

      setLatestCredential(data?.intern || null);
      setForm(initialForm);
      toast("Intern created with fresh credentials.", "success");
      await loadInterns();
    } catch {
      toast("Failed to add intern.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyText = async (value) => {
    try {
      await navigator.clipboard.writeText(value);
      toast("Copied to clipboard.", "success");
    } catch {
      toast("Clipboard permission denied.", "error");
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 md:py-10">
      <header className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-700">HR Control Center</p>
            <h1 className="text-2xl font-bold text-emerald-950 sm:text-3xl">Interview Task Portal</h1>
            <p className="mt-1 text-sm text-emerald-900/75">
              Create interns, share credentials, and monitor submissions.
            </p>
          </div>
          <button className="btn-secondary" onClick={() => logoutTo("/hr/login")}>
            Log Out
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-200 bg-white/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Total Interns</p>
            <p className="mt-1 text-2xl font-bold text-emerald-900">{totalStats.total}</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-white/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Completed</p>
            <p className="mt-1 text-2xl font-bold text-emerald-900">{totalStats.completed}</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-white/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Active Access</p>
            <p className="mt-1 text-2xl font-bold text-emerald-900">{totalStats.active}</p>
          </div>
        </div>
      </header>

      <section className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className="glass-card rounded-3xl p-5 lg:col-span-2">
          <h2 className="text-xl font-bold text-emerald-950">Add New Intern</h2>
          <form className="mt-4 space-y-4" onSubmit={addIntern}>
            <div>
              <label className="label">Full Name</label>
              <input
                className="input"
                required
                value={form.name}
                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                className="input"
                type="email"
                required
                value={form.email}
                onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                className="input"
                required
                value={form.phone}
                onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
              />
            </div>
            <button className="btn-primary w-full" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Generate Credentials"}
            </button>
          </form>

          <p className="mt-4 text-xs text-emerald-900/70">
            Optional promo update: check out https://interviewtask.online
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5 lg:col-span-3">
          <h2 className="text-xl font-bold text-emerald-950">Latest Credential</h2>
          {latestCredential ? (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-white/80 p-4">
              <pre className="whitespace-pre-wrap text-sm text-emerald-900">{latestCredential.credentialText}</pre>
              <button
                className="btn-secondary mt-3"
                onClick={() => copyText(latestCredential.credentialText)}
              >
                Copy Credentials
              </button>
            </div>
          ) : (
            <p className="mt-4 text-sm text-emerald-900/70">
              Create an intern to generate and copy credentials.
            </p>
          )}
        </div>
      </section>

      <section className="glass-card mt-6 rounded-3xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-emerald-950">Intern Records</h2>
          <button className="btn-secondary" onClick={loadInterns}>
            Refresh
          </button>
        </div>

        {loadingInterns ? (
          <p className="text-sm text-emerald-900/70">Loading interns...</p>
        ) : interns.length === 0 ? (
          <p className="text-sm text-emerald-900/70">No interns added yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {interns.map((intern) => (
              <article key={intern.id} className="rounded-2xl border border-emerald-200 bg-white/80 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-emerald-950">{intern.name}</h3>
                    <p className="text-xs text-emerald-800">{intern.email}</p>
                  </div>
                  <StatusPill intern={intern} />
                </div>

                <div className="mt-3 space-y-1 text-sm text-emerald-900/85">
                  <p>
                    <span className="font-semibold">ID:</span> {intern.internId}
                  </p>
                  <p>
                    <span className="font-semibold">Password:</span> {intern.password}
                  </p>
                  <p>
                    <span className="font-semibold">Created:</span> {formatDate(intern.createdAt)}
                  </p>
                  <p>
                    <span className="font-semibold">Credential Expires:</span>{" "}
                    {formatDate(intern.credentialExpiresAt)}
                  </p>
                  <p>
                    <span className="font-semibold">Timer Expires:</span> {formatDate(intern.timerExpiresAt)}
                  </p>
                </div>

                <button className="btn-secondary mt-3 w-full" onClick={() => copyText(intern.credentialText)}>
                  Copy Login Text
                </button>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
