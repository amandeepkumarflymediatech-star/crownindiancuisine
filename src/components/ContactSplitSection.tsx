import { Phone, Mail, MapPin, Clock, Facebook, Instagram } from "lucide-react";
import { site } from "@/lib/data";
import { ElementorDivider } from "@/components/ElementorDivider";
import { InquiryForm, type FormVariant } from "@/components/InquiryForm";

export function ContactSplitSection({
  variant = "contact",
  pageTitle = "Contact Us",
  leftHeading = "Contact Us",
  formHeading = "Enter Your Details",
  headingFont = "playball",
  formSurface = "dark",
  showHours = false,
  bgClass = "bg-[#fffaf3]",
}: {
  variant?: FormVariant;
  pageTitle?: string;
  leftHeading?: string;
  formHeading?: string;
  headingFont?: "playball" | "arizonia";
  formSurface?: "dark" | "orange";
  showHours?: boolean;
  bgClass?: string;
}) {
  const headingCls =
    headingFont === "arizonia"
      ? `font-arizonia text-[36px] md:text-[42px] font-medium leading-none ${formSurface === "orange" ? "text-black" : "text-white"}`
      : `font-playball text-[34px] md:text-[50px] font-medium leading-none ${formSurface === "orange" ? "text-black" : "text-white"}`;

  const leftCardHeadingCls =
    headingFont === "arizonia"
      ? "font-arizonia text-[36px] md:text-[42px] font-medium text-white leading-none"
      : "font-playball text-[34px] md:text-[50px] font-medium text-white leading-none";

  const rightCardCls =
    formSurface === "orange"
      ? "lg:col-span-7 bg-[#f99a08] rounded-[10px] shadow-[0_0_10px_0_rgba(0,0,0,0.2)] p-6 sm:p-8 text-black"
      : "lg:col-span-7 bg-black rounded-[10px] shadow-[0_0_10px_0_rgba(0,0,0,0.2)] p-6 sm:p-8 text-white";

  return (
    <section className={`py-[60px] px-5 ${bgClass}`}>
      <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Card (bg-form.jpg with dark 50% overlay) */}
        <div
          className="lg:col-span-5 relative rounded-[10px] overflow-hidden bg-cover bg-center p-6 sm:p-8 flex flex-col justify-between text-white"
          style={{
            backgroundImage: "url('/media/wp-content/uploads/2023/11/bg-form.jpg')",
          }}
        >
          <div className="absolute inset-0 bg-black/70" />
          <div className="relative z-10 space-y-5 font-poppins">
            <div>
              <h2 className={leftCardHeadingCls}>{leftHeading}</h2>
              <ElementorDivider align="left" variant="light" />
            </div>

            <div>
              <h3 className="text-[24px] sm:text-[28px] font-semibold text-white mb-1">
                Phone Number
              </h3>
              <a
                href={`tel:${site.phone}`}
                className="inline-flex items-center gap-2.5 text-white hover:text-[#f99a08] text-sm sm:text-base transition-colors"
              >
                <Phone className="w-4 h-4 shrink-0" />
                <span>{site.phone}</span>
              </a>
            </div>

            <div>
              <h3 className="text-[24px] sm:text-[28px] font-semibold text-white mb-1">
                Email
              </h3>
              <a
                href={`mailto:${site.email}`}
                className="inline-flex items-center gap-2.5 text-white hover:text-[#f99a08] text-sm sm:text-base transition-colors break-all"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>{site.email}</span>
              </a>
            </div>

            <div>
              <h3 className="text-[24px] sm:text-[28px] font-semibold text-white mb-1">
                Address
              </h3>
              <p className="inline-flex items-start gap-2.5 text-white text-sm sm:text-base">
                <MapPin className="w-4 h-4 shrink-0 mt-1" />
                <span>{site.address}</span>
              </p>
            </div>

            {showHours && (
              <div>
                <h3 className="text-[24px] sm:text-[28px] font-semibold text-white mb-1">
                  Timings
                </h3>
                <div className="space-y-1 text-sm text-gray-200">
                  {site.hours.map((h) => (
                    <p key={h.days} className="flex items-start gap-2">
                      <Clock className="w-4 h-4 shrink-0 mt-0.5 text-[#f99a08]" />
                      <span>
                        <strong className="text-white">{h.days}:</strong>{" "}
                        {h.slots.join(" | ")}
                      </span>
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="relative z-10 flex items-center gap-5 pt-6">
            <a
              href="https://www.facebook.com/crownindiancuisine/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="text-white hover:text-[#f99a08] transition-colors"
            >
              <Facebook className="w-6 h-6" />
            </a>
            <a
              href="https://www.instagram.com/crown.indiancuisine/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="text-white hover:text-[#f99a08] transition-colors"
            >
              <Instagram className="w-6 h-6" />
            </a>
          </div>
        </div>

        {/* Right Card (Black on Home / Orange #F99A08 on /contact-us/) */}
        <div className={rightCardCls}>
          <div className="mb-6">
            <h2 className={headingCls}>{formHeading}</h2>
            <ElementorDivider align="left" variant="light" />
          </div>

          <InquiryForm
            dark={formSurface === "dark"}
            surface={formSurface}
            embedded
            variant={variant}
            pageTitle={pageTitle}
            heading={formHeading}
          />
        </div>
      </div>
    </section>
  );
}
