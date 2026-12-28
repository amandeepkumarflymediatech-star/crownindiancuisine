import Image from "next/image";
import Link from "next/link";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  ChevronRight,
  Facebook,
  Instagram,
  Youtube,
} from "lucide-react";
import { site as defaultSite, type SiteConfig } from "@/lib/site";

export function SiteFooter({ siteConfig = defaultSite }: { siteConfig?: SiteConfig }) {
  const site = siteConfig;

  return (
    <footer className="relative bg-black text-white overflow-hidden">
      {/* Main Footer with textured background & curved Elementor top divider */}
      <div
        className="relative bg-cover bg-top bg-no-repeat"
        style={{
          backgroundImage: "url('/media/wp-content/uploads/2023/11/foterbg.jpg')",
        }}
      >
        <div className="absolute inset-0 bg-black/80" />

        {/* Top Shape Divider matching live Elementor footer */}
        <div
          aria-hidden="true"
          className="relative z-10 w-full overflow-hidden leading-none pointer-events-none"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 1000 100"
            preserveAspectRatio="none"
            className="w-[calc(126%+1.3px)] -ml-[13%] h-[27px] md:h-[47px] fill-white block"
          >
            <path d="M194,99c186.7,0.7,305-78.3,306-97.2c1,18.9,119.3,97.9,306,97.2c114.3-0.3,194,0.3,194,0.3s0-91.7,0-100c0,0,0,0,0-0 L0,0v99.3C0,99.3,79.7,98.7,194,99z" />
          </svg>
        </div>

        <div className="relative z-10 max-w-[1200px] mx-auto px-5 py-10 space-y-10">
          {/* Top Centered Brand & Gold Socials */}
          <div className="flex flex-col items-center text-center gap-5 pb-8 border-b border-white/10">
            <Link href="/" className="inline-block">
              <Image
                src={site.logo}
                alt="Crown Indian Cuisine"
                width={184}
                height={118}
                sizes="184px"
                className="w-[184px] h-auto object-contain"
              />
            </Link>
            <div className="flex items-center justify-center gap-9">
              <a
                href="https://www.facebook.com/crownindiancuisine/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="text-[#f99a08] hover:text-white transition-colors"
              >
                <Facebook className="w-5 h-5" />
              </a>
              <a
                href="https://www.instagram.com/crown.indiancuisine/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="text-[#f99a08] hover:text-white transition-colors"
              >
                <Instagram className="w-5 h-5" />
              </a>
              <a
                href="https://www.youtube.com/@CrownIndianCuisine"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="text-[#f99a08] hover:text-white transition-colors"
              >
                <Youtube className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* 4-Column Details matching live footer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 font-poppins">
            {/* About Us */}
            <div>
              <h2 className="font-arizonia text-[34px] md:text-[38px] font-normal text-white leading-tight mb-3">
                About Us
              </h2>
              <p className="text-sm text-white/95 leading-relaxed">
                At Crown Indian Cuisine, you are welcome to indulge in the authentic
                delights of Indian cuisine in the heart of Wollongong.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h2 className="font-arizonia text-[34px] md:text-[38px] font-normal text-white leading-tight mb-3">
                Quick Links
              </h2>
              <ul className="space-y-2.5 text-sm">
                {[
                  { label: "Home", href: "/" },
                  { label: "About Us", href: "/about-us/" },
                  { label: "Our Menu", href: "/our-menu/" },
                  { label: "Offers", href: "/offers/" },
                  { label: "Catering", href: "/catering/" },
                  { label: "Blog", href: "/blog/" },
                  { label: "Contact Us", href: "/contact-us/" },
                ].map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex items-center gap-2 text-white hover:text-[#f99a08] transition-colors"
                    >
                      <ChevronRight className="w-4 h-4 text-[#f99a08] shrink-0" />
                      <span>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact Us */}
            <div>
              <h2 className="font-arizonia text-[34px] md:text-[38px] font-normal text-white leading-tight mb-3">
                Contact Us
              </h2>
              <ul className="space-y-3.5 text-sm">
                <li>
                  <a
                    href={`tel:${site.phone}`}
                    className="flex items-start gap-2.5 text-white hover:text-[#f99a08] transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#f99a08] shrink-0 mt-0.5" />
                    <span>{site.phone}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${site.email}`}
                    className="flex items-start gap-2.5 text-white hover:text-[#f99a08] transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#f99a08] shrink-0 mt-0.5" />
                    <span>{site.email}</span>
                  </a>
                </li>
                <li className="flex items-start gap-2.5 text-white">
                  <MapPin className="w-4 h-4 text-[#f99a08] shrink-0 mt-0.5" />
                  <span>{site.address}</span>
                </li>
              </ul>
            </div>

            {/* Timings */}
            <div>
              <h2 className="font-arizonia text-[34px] md:text-[38px] font-normal text-white leading-tight mb-3">
                Timings
              </h2>
              <div className="space-y-3 text-sm">
                {site.hours.map((h) => (
                  <div key={h.days}>
                    <p className="font-semibold text-white mb-1">{h.days}</p>
                    <ul className="space-y-1.5">
                      {h.slots.map((slot) => (
                        <li key={slot} className="flex items-center gap-2 text-gray-200">
                          <Clock className="w-4 h-4 text-[#f99a08] shrink-0" />
                          <span>{slot}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Solid Black Copyright Bar */}
      <div className="bg-black py-4 px-5 border-t border-white/10">
        <p className="text-center font-poppins text-sm text-white">
          Copyright © {new Date().getFullYear()} Crown Indian Cuisine. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
