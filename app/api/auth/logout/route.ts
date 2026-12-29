import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { buildClearedSessionCookie, deleteSessionByToken, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  await deleteSessionByToken(rawToken);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(buildClearedSessionCookie());
  return res;
}