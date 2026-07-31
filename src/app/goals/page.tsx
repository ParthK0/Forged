"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function GoalsPageRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/boards");
  }, [router]);

  return (
    <div style={{ padding: "3rem 0", textAlign: "center", color: "var(--text-muted)" }}>
      Redirecting to Visual Canvas...
    </div>
  );
}
