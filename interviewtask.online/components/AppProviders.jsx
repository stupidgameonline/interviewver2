"use client";

import { ToastProvider } from "@/components/ToastProvider";

export default function AppProviders({ children }) {
  return <ToastProvider>{children}</ToastProvider>;
}
