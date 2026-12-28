"use client";

import { useState } from "react";
import { Send, CheckCircle2, AlertCircle } from "lucide-react";
import { TurnstileWidget } from "./TurnstileWidget";

export type FormVariant = "contact" | "booking" | "catering" | "event";

const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";

const SERVICE_TIME_SLOTS = [
  { label: "9:00 AM (Sat–Sun Breakfast)", value: "9:00 AM" },
  { label: "9:30 AM (Sat–Sun Breakfast)", value: "9:30 AM" },
  { label: "10:00 AM (Sat–Sun Breakfast)", value: "10:00 AM" },
  { label: "10:30 AM (Sat–Sun Breakfast)", value: "10:30 AM" },
  { label: "11:00 AM (Sat–Sun Breakfast)", value: "11:00 AM" },
  { label: "11:30 AM (Lunch)", value: "11:30 AM" },
  { label: "12:00 PM (Lunch)", value: "12:00 PM" },
  { label: "12:30 PM (Lunch)", value: "12:30 PM" },
  { label: "1:00 PM (Lunch)", value: "1:00 PM" },
  { label: "1:30 PM (Lunch)", value: "1:30 PM" },
  { label: "2:00 PM (Lunch)", value: "2:00 PM" },
  { label: "2:30 PM (Lunch)", value: "2:30 PM" },
  { label: "4:30 PM (Dinner)", value: "4:30 PM" },
  { label: "5:00 PM (Dinner)", value: "5:00 PM" },
  { label: "5:30 PM (Dinner)", value: "5:30 PM" },
  { label: "6:00 PM (Dinner)", value: "6:00 PM" },
  { label: "6:30 PM (Dinner)", value: "6:30 PM" },
  { label: "7:00 PM (Dinner)", value: "7:00 PM" },
  { label: "7:30 PM (Dinner)", value: "7:30 PM" },
  { label: "8:00 PM (Dinner)", value: "8:00 PM" },
  { label: "8:30 PM (Dinner)", value: "8:30 PM" },
  { label: "9:00 PM (Dinner)", value: "9:00 PM" },
];

export function InquiryForm({
  variant = "contact",
  pageTitle = "Website Inquiry",
  heading = "Send Us a Message",
  subheading = "We'll get back to you promptly.",
  dark = false,
  embedded = false,
  surface,
}: {
  variant?: FormVariant;
  pageTitle?: string;
  heading?: string;
  subheading?: string;
  dark?: boolean;
  embedded?: boolean;
  surface?: "light" | "dark" | "orange";
}) {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    date: "",
    time: "",
    guests: "",
    message: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const needsReservation = variant === "booking" || variant === "event" || variant === "catering";
    if (needsReservation) {
      if (!form.date.trim() || !form.time.trim() || !form.guests.trim() || Number(form.guests) < 1) {
        setStatus("error");
        setFeedback("Please select your preferred date, time slot, and number of guests.");
        return;
      }
    }
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setStatus("error");
      setFeedback("Please complete the CAPTCHA verification before submitting.");
      return;
    }
    setStatus("submitting");
    setFeedback("");

    try {
      const res = await fetch("/api/contact/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, variant, pageTitle, turnstileToken }),
      });
      const data = await res.json();
      setTurnstileToken("");
      setTurnstileResetKey((k) => k + 1);
      if (!res.ok) {
        setStatus("error");
        setFeedback(data.error || "Something went wrong. Please call us directly.");
        return;
      }
      setStatus("success");
      setFeedback(data.message || "Thank you! Your inquiry has been received.");
      setForm({ name: "", email: "", phone: "", date: "", time: "", guests: "", message: "" });
    } catch {
      setTurnstileToken("");
      setTurnstileResetKey((k) => k + 1);
      setStatus("error");
      setFeedback("Network error. Please try again or call 0242505674.");
    }
  };

  const effectiveSurface = surface || (dark ? "dark" : "light");
  const isOrange = effectiveSurface === "orange";
  const isDark = effectiveSurface === "dark";

  const inputCls = isDark
    ? "w-full rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-sm text-white placeholder-gray-400 focus:outline-none focus:border-[#f99a08]"
    : isOrange
    ? "w-full rounded-[6px] bg-white border border-black/10 px-3.5 py-2.5 text-sm text-black placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-black"
    : "w-full rounded-xl bg-gray-50 border border-gray-200 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#f99a08] focus:bg-white";

  const showReservationFields = variant === "booking" || variant === "event" || variant === "catering";

  return (
    <div
      className={
        embedded
          ? isOrange
            ? "text-black"
            : "text-white"
          : `rounded-2xl p-6 sm:p-8 shadow-lg border ${
              isDark
                ? "bg-[#141414] border-white/10 text-white"
                : "bg-white border-gray-200 text-gray-900"
            }`
      }
    >
      {!embedded && (
        <>
          <h3 className={`text-2xl font-bold mb-1 ${isDark ? "text-white" : "text-[#141b38]"}`}>
            {heading}
          </h3>
          <p className={`text-sm mb-6 ${isDark ? "text-gray-400" : "text-gray-500"}`}>
            {subheading}
          </p>
        </>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            required
            placeholder="Enter your name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={inputCls}
          />
          <input
            type="email"
            required
            placeholder="Enter your email *"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={inputCls}
          />
        </div>

        <input
          type="tel"
          required
          placeholder="Enter your phone number *"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          className={inputCls}
        />

        {showReservationFields && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input
                type="date"
                required
                min={new Date().toISOString().slice(0, 10)}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className={inputCls}
                aria-label="Preferred date"
              />
              <select
                required
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
                className={inputCls}
                aria-label="Preferred time slot"
              >
                <option value="">Select time slot *</option>
                {SERVICE_TIME_SLOTS.map((slot) => (
                  <option key={slot.value} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                min={1}
                max={200}
                placeholder="No. of guests *"
                value={form.guests}
                onChange={(e) => setForm({ ...form, guests: e.target.value })}
                className={inputCls}
                aria-label="Number of guests"
              />
            </div>
            <p className={`text-xs ${isDark ? "text-gray-300" : isOrange ? "text-black/80" : "text-gray-600"}`}>
              Mon–Fri: Lunch 11:30 am – 3:00 pm, Dinner 4:30 pm – 9:30 pm. Sat–Sun: Breakfast &amp; Lunch 9:00 am – 3:00 pm, Dinner 4:30 pm – 9:30 pm. We confirm requests within 2 hours during opening hours.
            </p>
          </div>
        )}

        <textarea
          rows={4}
          required={!showReservationFields}
          placeholder={
            showReservationFields
              ? "Dietary notes, seating preferences, or special requests (optional)"
              : "Type your message here... *"
          }
          value={form.message}
          onChange={(e) => setForm({ ...form, message: e.target.value })}
          className={inputCls}
        />

        {TURNSTILE_SITE_KEY && (
          <TurnstileWidget
            siteKey={TURNSTILE_SITE_KEY}
            theme={isDark ? "dark" : "light"}
            resetKey={turnstileResetKey}
            onVerify={(token) => setTurnstileToken(token)}
            onExpire={() => setTurnstileToken("")}
          />
        )}

        <button
          type="submit"
          disabled={status === "submitting"}
          className={`w-full inline-flex items-center justify-center gap-2 disabled:opacity-60 font-bold py-3.5 px-6 rounded-full transition-colors cursor-pointer ${
            isOrange
              ? "bg-black hover:bg-[#1a1a1a] text-white"
              : "bg-[#f99a08] hover:bg-[#e08900] text-black"
          }`}
        >
          <Send className="w-4 h-4" />
          {status === "submitting" ? "Sending..." : variant === "booking" ? "Request Table Booking" : "Send Message"}
        </button>

        {status === "success" && (
          <div className="flex items-start gap-2 text-sm text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{feedback}</span>
          </div>
        )}
        {status === "error" && (
          <div className="flex items-start gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl p-3">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{feedback}</span>
          </div>
        )}
      </form>
    </div>
  );
}
