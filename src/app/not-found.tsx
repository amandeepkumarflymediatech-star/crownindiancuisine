import Link from "next/link";

export default function NotFound() {
  return (
    <section className="max-w-3xl mx-auto px-4 py-24 text-center space-y-5">
      <span className="inline-block text-xs font-bold uppercase tracking-widest text-[#d98200] bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
        404 • Page Not Found
      </span>
      <h1 className="text-4xl font-extrabold text-[#141b38]">
        We couldn&apos;t find that page
      </h1>
      <p className="text-gray-600">
        Explore our authentic Indian menu, latest offers, or return to the homepage.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link
          href="/"
          className="bg-[#f99a08] hover:bg-[#e08900] text-black font-bold px-6 py-3 rounded-full text-sm"
        >
          Go Home
        </Link>
        <Link
          href="/our-menu/"
          className="bg-[#141b38] hover:bg-[#1f2954] text-white font-bold px-6 py-3 rounded-full text-sm"
        >
          View Our Menu
        </Link>
      </div>
    </section>
  );
}
