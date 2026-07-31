import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getExpectedSessionToken, isValidSession } from "@/lib/auth-session";

export async function GET() {
  const cookieStore = await cookies();
  const session = cookieStore.get("forged_session");
  const authenticated = isValidSession(session?.value);
  return NextResponse.json({ authenticated });
}

export async function POST(req: Request) {
  try {
    const { pin } = await req.json();
    const expectedPin = process.env.FORGED_PIN || "1234";

    if (typeof pin === "string" && pin.trim() === expectedPin.trim()) {
      const sessionToken = getExpectedSessionToken();
      const response = NextResponse.json({ success: true });
      response.cookies.set("forged_session", sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60, // 30 days
        path: "/",
      });
      return response;
    }

    return NextResponse.json({ error: "Invalid PIN" }, { status: 401 });
  } catch (error) {
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.delete("forged_session");
  return response;
}
