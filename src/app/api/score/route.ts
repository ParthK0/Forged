import { NextResponse } from "next/server";
import { calculateGlobalScore } from "@/services/score";

export async function GET() {
  try {
    const scoreData = await calculateGlobalScore();
    return NextResponse.json(scoreData);
  } catch (error) {
    console.error("GET /api/score error:", error);
    return NextResponse.json({
      score: 0,
      bestStreak: 0,
      badge: { label: "Getting Started", color: "#6b7280", bgColor: "rgba(107, 114, 128, 0.15)", icon: "🎯" },
    });
  }
}
