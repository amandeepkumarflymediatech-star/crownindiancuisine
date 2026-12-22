export interface TurnstileVerifyResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

export function isTurnstileEnabled(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY?.trim());
}

export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string | null
): Promise<TurnstileVerifyResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return { ok: true, skipped: true };
  }

  const cleanToken = (token || "").trim();
  if (!cleanToken) {
    return {
      ok: false,
      error: "Please complete the security verification (Turnstile CAPTCHA).",
    };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: cleanToken,
    });
    if (remoteIp) {
      body.set("remoteip", remoteIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      }
    );

    if (!res.ok) {
      return {
        ok: false,
        error: "Unable to verify CAPTCHA with Cloudflare. Please try again.",
      };
    }

    const data = (await res.json()) as {
      success?: boolean;
      "error-codes"?: string[];
    };

    if (!data.success) {
      return {
        ok: false,
        error: "CAPTCHA verification failed or expired. Please try again.",
      };
    }

    return { ok: true };
  } catch (err) {
    console.error("[Turnstile Verify Error]", err);
    return {
      ok: false,
      error: "CAPTCHA verification error. Please try again.",
    };
  }
}
