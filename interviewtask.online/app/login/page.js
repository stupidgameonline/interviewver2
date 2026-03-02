"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ToastProvider";

async function parseResponse(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export default function InternLoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [internId, setInternId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await fetch("/api/auth/session", { cache: "no-store" });
        const data = await parseResponse(response);

        if (!data?.authenticated) return;

        if (data.user?.role === "intern") {
          router.replace("/interview");
          return;
        }

        if (data.user?.role === "hr") {
          router.replace("/hr/dashboard");
        }
      } catch {
        // Ignore session precheck failures and allow manual login.
      }
    };

    checkSession();
  }, [router]);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          role: "intern",
          internId: internId.trim(),
          password
        })
      });

      const data = await parseResponse(response);

      if (!response.ok) {
        if (data?.code === "ACCESS_EXPIRED") {
          setError("Your access window has closed. Please contact HR.");
        } else {
          setError(data?.message || "Invalid intern ID or password.");
        }
        return;
      }

      toast("Login successful.", "success");
      router.push("/interview");
      router.refresh();
    } catch {
      setError("Login failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl items-center px-4 py-8 sm:px-6">
      <section className="grid w-full gap-6 lg:grid-cols-2">
        <div className="glass-card order-2 rounded-3xl p-5 sm:p-7 lg:order-1">
          <p className="text-sm font-semibold text-emerald-700">Intern Login</p>
          <h1 className="mt-2 text-3xl font-bold text-emerald-950">Welcome, Future Intern 👋</h1>
          <p className="mt-2 text-sm text-emerald-900/80">
            Enter the credentials your HR team shared with you
          </p>

          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <div>
              <label className="label">Intern ID</label>
              <input
                className="input"
                value={internId}
                required
                onChange={(event) => setInternId(event.target.value)}
                placeholder="IT_firstname1234"
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                className="input"
                value={password}
                required
                type="password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="firstname@123456"
              />
            </div>

            {error ? <p className="text-sm font-medium text-rose-700">{error}</p> : null}

            <button className="btn-primary w-full" disabled={isSubmitting}>
              {isSubmitting ? "Signing in..." : "Continue to Dashboard"}
            </button>
          </form>

          <p className="mt-5 text-sm text-emerald-900/75">
            HR team?{" "}
            <Link href="/hr/login" className="font-semibold text-emerald-800">
              Login here
            </Link>
          </p>
        </div>

        <div className="glass-card order-1 flex items-center rounded-3xl p-4 lg:order-2">
          <Image
            src="/login-visual.svg"
            alt="Intern login illustration"
            width={900}
            height={900}
            priority
            className="h-auto w-full rounded-2xl"
          />
        </div>
      </section>
    </main>
  );
}
