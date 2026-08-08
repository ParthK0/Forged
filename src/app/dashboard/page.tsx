"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DashboardRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/");
  }, [router]);

  return (
    <div style={{ padding: "2rem", color: "var(--text-muted)" }}>
      Redirecting to Dashboard Home...
    </div>
  );
}

