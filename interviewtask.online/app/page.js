import Image from "next/image";
import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-between px-5 py-8 sm:px-8 md:px-12">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Image
            src="/task-logo.svg"
            alt="Interview Task"
            width={42}
            height={42}
            priority
            className="animate-float"
          />
          <p className="text-lg font-semibold text-emerald-900">Interview Task</p>
        </div>
        <Link href="/hr/login" className="btn-secondary text-sm">
          HR Login
        </Link>
      </header>

      <section className="grid items-center gap-10 py-8 md:grid-cols-2">
        <div className="space-y-6">
          <p className="inline-flex items-center rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-800">
            ✦ Unpaid · Fully Skill-Based · Life-Changing
          </p>
          <div className="space-y-4">
            <h1 className="text-4xl font-bold leading-tight text-emerald-950 sm:text-5xl">
              Learn. Create. Get Hired.
            </h1>
            <p className="max-w-xl text-lg text-emerald-900/80">
              2 months. Real Skills. Zero Fluff. This changes everything.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/login" className="btn-primary shadow-glow">
              Apply Now — It&apos;s Free
            </Link>
            <Link href="/login" className="btn-secondary">
              Intern Login
            </Link>
          </div>
        </div>

        <div className="glass-card relative overflow-hidden rounded-3xl p-6 sm:p-8">
          <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-100/70" />
          <div className="absolute -bottom-16 -left-10 h-52 w-52 rounded-full bg-emerald-200/55" />
          <div className="relative space-y-4">
            <Image
              src="/hero-card.svg"
              alt="Interview challenge"
              width={500}
              height={360}
              className="w-full rounded-2xl border border-emerald-900/10"
              priority
            />
            <p className="text-sm text-emerald-900/70">
              Build proof of work in one focused sprint. Submit once. Impress forever.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-emerald-900/10 pt-5 text-center text-sm text-emerald-900/70">
        Interview Task © 2025 | Built with ❤️ and AI
      </footer>
    </main>
  );
}
