import { NextResponse } from "next/server";
import {
  insertInquiry,
  isDatabaseConfigured,
  markInquiryEmailSent,
} from "@/lib/db";
import { sendInquiryEmail, type InquiryEmailInput } from "@/lib/mailer";
import { verifyTurnstileToken } from "@/lib/turnstile.server";
import { site } from "@/lib/site";

interface ContactPayload {
  name?: string;
  email?: string;
  phone?: string;
  date?: string;
  time?: string;
  guests?: string;
  message?: string;
  variant?: string;
  pageTitle?: string;
  turnstileToken?: string;
}

const VALID_VARIANTS = new Set(["contact", "booking", "catering", "event"]);

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ContactPayload;
    const rawVariant = (body.variant || "contact").trim();
    const variant = VALID_VARIANTS.has(rawVariant) ? rawVariant : "contact";
    const isReservation = variant === "booking" || variant === "catering" || variant === "event";
    const name = (body.name || "").trim();
    const email = (body.email || "").trim();
    const phone = (body.phone || "").trim();
    const date = (body.date || "").trim();
    const time = (body.time || "").trim();
    const guestsRaw = String(body.guests ?? "").trim();
    const guestsNum = Number(guestsRaw);
    const message = (body.message || "").trim();

    if (!name || !email || !phone) {
      return NextResponse.json(
        { error: "Please fill in your name, email, and phone number." },
        { status: 400 }
      );
    }

    if (isReservation) {
      if (!date || !time || !guestsRaw || !Number.isFinite(guestsNum) || guestsNum < 1) {
        return NextResponse.json(
          { error: "Please select a preferred date, time slot, and valid number of guests." },
          { status: 400 }
        );
      }
    } else if (!message) {
      return NextResponse.json(
        { error: "Please fill in your name, email, phone number, and message." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const forwardedFor = request.headers.get("x-forwarded-for");
    const clientIp =
      forwardedFor?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      null;
    const captcha = await verifyTurnstileToken(
      body.turnstileToken || "",
      clientIp
    );
    if (!captcha.ok) {
      return NextResponse.json(
        { error: captcha.error || "CAPTCHA verification failed." },
        { status: 400 }
      );
    }

    const typedVariant = variant as InquiryEmailInput["variant"];

    const payload: InquiryEmailInput = {
      variant: typedVariant,
      pageTitle: (body.pageTitle || "Website").trim(),
      name,
      email,
      phone,
      date: date || null,
      time: time || null,
      guests: guestsRaw || null,
      message: message || "(No additional notes provided)",
    };

    // 1. Persist to MySQL if configured
    let inquiryId: number | null = null;
    if (isDatabaseConfigured()) {
      try {
        inquiryId = await insertInquiry(payload);
      } catch (dbErr) {
        console.error("[MySQL Insert Error]", dbErr);
        return NextResponse.json(
          {
            error: `Database connection failed while saving your request. Please check MySQL settings or call us on ${site.phoneDisplay}.`,
          },
          { status: 503 }
        );
      }
    }

    // 2. Send email via Nodemailer
    let emailSent = false;
    try {
      await sendInquiryEmail(payload);
      emailSent = true;
      if (inquiryId !== null) {
        await markInquiryEmailSent(inquiryId);
      }
    } catch (mailErr) {
      if (mailErr instanceof Error && mailErr.message === "SMTP_NOT_CONFIGURED") {
        // If saved in MySQL already, acknowledge DB save while noting email isn't configured yet
        if (inquiryId !== null) {
          return NextResponse.json({
            ok: true,
            id: inquiryId,
            emailSent: false,
            message: `Your request (#${inquiryId}) was saved, though SMTP email is not configured yet. For urgent requests, call ${site.phoneDisplay}.`,
          });
        }
        return NextResponse.json(
          {
            error: `Neither MySQL nor SMTP is configured yet. Please configure .env.local or call us directly on ${site.phoneDisplay}.`,
          },
          { status: 503 }
        );
      }
      console.error("[Mailer Error]", mailErr);
      if (inquiryId === null) {
        return NextResponse.json(
          {
            error: `Unable to send your email right now. Please try again or call us on ${site.phoneDisplay}.`,
          },
          { status: 500 }
        );
      }
    }

    const isBooking = variant === "booking" || variant === "event";
    return NextResponse.json({
      ok: true,
      id: inquiryId,
      emailSent,
      message: isBooking
        ? `Thank you! Your reservation request has been received. For urgent bookings, call ${site.phoneDisplay}.`
        : `Thank you! Your message has been received. For immediate assistance, call ${site.phoneDisplay}.`,
    });
  } catch (err) {
    console.error("[Contact API Error]", err);
    return NextResponse.json(
      {
        error: `Invalid request. Please try again or call us on ${site.phoneDisplay}.`,
      },
      { status: 400 }
    );
  }
}
