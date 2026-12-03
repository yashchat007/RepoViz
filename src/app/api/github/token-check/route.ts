import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import {
  getGitHubAccessTokenForUser,
  GitHubAuthError,
} from "@server/github";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { ok: false, code: "UNAUTHORIZED", message: "Not signed in" },
      { status: 401 },
    );
  }

  try {
    await getGitHubAccessTokenForUser(userId);
    return NextResponse.json({
      ok: true,
      message: "GitHub token available for this user (not exposed).",
    });
  } catch (e) {
    if (e instanceof GitHubAuthError) {
      return NextResponse.json(
        { ok: false, code: e.code, message: e.message },
        { status: 400 },
      );
    }
    throw e;
  }
}