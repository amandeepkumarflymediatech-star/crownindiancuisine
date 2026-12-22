import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ElementorDivider } from "@/components/ElementorDivider";

export function PageHeaderBanner({
  title,
  subtitle,
  breadcrumbLabel,
  bgImage = "/media/wp-content/uploads/2023/11/bread01.jpg",
  bottomFill = "cream",
  titleFont = "playball",
}: {
  title: string;
  subtitle?: string;
  breadcrumbLabel?: string;
  bgImage?: string;
  bottomFill?: "cream" | "white";
  titleFont?: "playball" | "arizonia";
}) {
  const shapeFill = bottomFill === "white" ? "fill-white" : "fill-[#fffaf3]";
  const headingFontCls =
    titleFont === "arizonia" ? "font-arizonia" : "font-playball";

  return (
    <section className="relative bg-black text-white min-h-[290px] sm:min-h-[350px] md:min-h-[399px] flex items-center justify-center overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url('${bgImage}')` }}
      />
      <div className="absolute inset-0 bg-black/45" />

      <div className="relative z-10 max-w-[1200px] mx-auto px-5 py-16 text-center">
        <div className="inline-flex items-center gap-1.5 font-poppins text-xs text-gray-200 mb-3">
          <Link href="/" className="hover:text-[#f99a08] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-[#f99a08]" />
          <span className="text-[#f99a08] font-medium">{breadcrumbLabel || title}</span>
        </div>

        <h1 className={`${headingFontCls} text-[40px] sm:text-[52px] md:text-[62px] font-medium text-white leading-[1.15]`}>
          {title}
        </h1>

        <ElementorDivider align="center" variant="light" />

        {subtitle && (
          <p className="mt-2 font-poppins text-gray-100 max-w-2xl mx-auto text-sm sm:text-base">
            {subtitle}
          </p>
        )}
      </div>

      {/* Bottom Book Wave Divider matching live Elementor inner banners */}
      <div
        aria-hidden="true"
        className="absolute bottom-0 left-0 right-0 z-10 w-full overflow-hidden leading-none pointer-events-none rotate-180"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 1000 100"
          preserveAspectRatio="none"
          className={`w-[calc(126%+1.3px)] -ml-[13%] h-[28px] md:h-[39px] block ${shapeFill}`}
        >
          <path d="M194,99c186.7,0.7,305-78.3,306-97.2c1,18.9,119.3,97.9,306,97.2c114.3-0.3,194,0.3,194,0.3s0-91.7,0-100c0,0,0,0,0-0 L0,0v99.3C0,99.3,79.7,98.7,194,99z" />
        </svg>
      </div>
    </section>
  );
}
