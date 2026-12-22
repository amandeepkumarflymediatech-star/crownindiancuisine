"use client";

import { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { ElementorDivider } from "@/components/ElementorDivider";
import type { PageFaq } from "@/lib/data";

export function FaqAccordion({
  faqs,
  title = "FAQ",
  variant = "default",
}: {
  faqs: PageFaq[];
  title?: string;
  variant?: "default" | "live" | "catering";
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  if (!faqs || faqs.length === 0) return null;

  if (variant === "catering") {
    return (
      <section className="pb-[60px] pt-2 px-5 bg-[#fffaf3]">
        <div className="max-w-[1200px] mx-auto">
          <div className="text-center mb-8">
            <h2 className="font-arizonia text-[34px] md:text-[50px] font-medium text-[#f99a08] leading-tight">
              {title}
            </h2>
          </div>

          <div className="max-w-[1100px] mx-auto bg-white border border-[#b6b4b4] rounded-[24px] overflow-hidden divide-y divide-gray-200">
            {faqs.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className={`w-full py-4 px-5 text-left flex items-center justify-between gap-4 font-poppins text-[16px] font-medium transition-colors cursor-pointer ${
                      isOpen
                        ? "text-[#f99a08]"
                        : "text-[#171818] hover:text-[#f99a08]"
                    }`}
                  >
                    <span>{faq.question}</span>
                    {isOpen ? (
                      <Minus className="w-4 h-4 text-[#f99a08] shrink-0" />
                    ) : (
                      <Plus className="w-4 h-4 text-[#f99a08] shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="bg-black text-white px-5 py-4 font-poppins text-[16px] font-light leading-relaxed">
                      {faq.answerHtml ? (
                        <div
                          className="space-y-2 [&_p]:mb-2 [&_a]:text-[#f99a08] [&_a]:underline"
                          dangerouslySetInnerHTML={{ __html: faq.answerHtml }}
                        />
                      ) : (
                        faq.answer
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  if (variant === "live") {
    return (
      <section className="pt-[70px] pb-12 px-5 bg-white">
        <div className="max-w-[1280px] mx-auto">
          <div className="text-center mb-8">
            <h2 className="font-playball text-[34px] md:text-[50px] font-medium text-black leading-tight">
              {title}
            </h2>
            <ElementorDivider align="center" variant="dark" />
          </div>

          <div className="max-w-4xl mx-auto divide-y divide-gray-200">
            {faqs.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={idx}>
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className={`w-full py-4 px-2 text-left flex items-center justify-between gap-4 font-poppins text-[16px] font-medium transition-colors cursor-pointer ${
                      isOpen
                        ? "text-[#f99a08]"
                        : "text-[#171818] hover:text-[#f99a08]"
                    }`}
                  >
                    <span>{faq.question}</span>
                    {isOpen ? (
                      <Minus className="w-4 h-4 text-[#f99a08] shrink-0" />
                    ) : (
                      <Plus className="w-4 h-4 text-[#171818] shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-2 pb-4 pt-1 font-poppins text-sm text-gray-700 leading-relaxed">
                      {faq.answerHtml ? (
                        <div
                          className="wp-prose text-sm"
                          dangerouslySetInnerHTML={{ __html: faq.answerHtml }}
                        />
                      ) : (
                        faq.answer
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-14 bg-[#fffaf2]">
      <div className="max-w-4xl mx-auto px-4">
        <div className="text-center mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-[#d98200]">
            Got Questions?
          </span>
          <h2 className="text-3xl font-bold text-[#141b38] mt-1">{title}</h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="bg-white border border-amber-200/70 rounded-xl overflow-hidden shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-[#141b38] hover:bg-amber-50/40 transition-colors cursor-pointer"
                >
                  <span>{faq.question}</span>
                  {isOpen ? (
                    <Minus className="w-4 h-4 text-[#f99a08] shrink-0" />
                  ) : (
                    <Plus className="w-4 h-4 text-[#f99a08] shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-2 text-sm text-gray-600 leading-relaxed border-t border-amber-100">
                    {faq.answerHtml ? (
                      <div
                        className="wp-prose text-sm"
                        dangerouslySetInnerHTML={{ __html: faq.answerHtml }}
                      />
                    ) : (
                      faq.answer
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
