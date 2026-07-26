import Link from "next/link";
import { ArrowUpRight, Building2, Sparkles, UserRound } from "lucide-react";

import { BrandLogo } from "@/components/ui/BrandLogo";

const platformLinks = [
  {
    label: "Services",
    href: "/#services",
  },
  {
    label: "How it works",
    href: "/#how-it-works",
  },
  {
    label: "About SELA",
    href: "/#about-us",
  },
];

const serviceLinks = [
  {
    label: "Billboards",
    href: "/billboards",
  },
  {
    label: "Events & Exhibitions",
    href: "/exhibitions",
  },
];

export function PublicFooter() {
  return (
    <footer className="relative mt-14 overflow-hidden rounded-t-[3rem] bg-[#071527] px-4 pb-7 pt-14 text-white sm:mt-20 sm:pt-16">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-40 -top-44 h-[520px] w-[520px] rounded-full bg-[#F5A623]/18 blur-[120px]" />

        <div className="absolute -bottom-52 left-[12%] h-[560px] w-[560px] rounded-full bg-[#2D4F7F]/32 blur-[140px]" />

        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:72px_72px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      </div>

      <div className="relative mx-auto max-w-7xl">
        <div className="grid gap-10 border-b border-white/10 pb-11 lg:grid-cols-[1.25fr_0.75fr_0.75fr_1fr]">
          <div>
            <BrandLogo />

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3.5 py-2 backdrop-blur-xl">
              <Sparkles className="h-3.5 w-3.5 text-[#F5A623]" />

              <span className="text-[10px] font-black uppercase tracking-[0.22em] text-[#F5A623]">
                One advertising platform
              </span>
            </div>

            <p className="mt-5 max-w-md text-sm font-semibold leading-7 text-white/55">
              SELA connects clients with advertising and marketing service
              providers through one clear digital experience.
            </p>
          </div>

          <FooterColumn title="Platform" links={platformLinks} />

          <FooterColumn title="Available now" links={serviceLinks} />

          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-white/38">
              Access SELA
            </p>

            <div className="mt-4 grid gap-3">
              <Link
                href="/customer/login"
                className="group flex items-center gap-3 rounded-[1.1rem] border border-white/10 bg-white/[0.06] p-3 transition duration-200 hover:-translate-y-0.5 hover:border-[#F5A623]/25 hover:bg-white/[0.09]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-[0.85rem] bg-[#F5A623] text-[#071527]">
                  <UserRound className="h-4 w-4" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-black text-white">
                    Client portal
                  </span>

                  <span className="block text-xs font-semibold text-white/42">
                    Explore and request services
                  </span>
                </span>

                <ArrowUpRight className="h-4 w-4 text-white/35 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#F5A623]" />
              </Link>

              <Link
                href="/company/login"
                className="group flex items-center gap-3 rounded-[1.1rem] border border-white/10 bg-white/[0.06] p-3 transition duration-200 hover:-translate-y-0.5 hover:border-[#F5A623]/25 hover:bg-white/[0.09]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-[0.85rem] bg-white/10 text-white">
                  <Building2 className="h-4 w-4" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-black text-white">
                    Company portal
                  </span>

                  <span className="block text-xs font-semibold text-white/42">
                    Manage company services
                  </span>
                </span>

                <ArrowUpRight className="h-4 w-4 text-white/35 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#F5A623]" />
              </Link>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-semibold text-white/38">
            © {new Date().getFullYear()} SELA Digital Ads Platform. All rights
            reserved.
          </p>

          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#F5A623]/70">
            Advertising. Connected.
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: Array<{
    label: string;
    href: string;
  }>;
}) {
  return (
    <div>
      <p className="text-xs font-black uppercase tracking-[0.2em] text-white/38">
        {title}
      </p>

      <div className="mt-4 grid gap-3">
        {links.map((link) => (
          <Link
            key={link.label}
            href={link.href}
            className="group flex w-fit items-center gap-2 text-sm font-bold text-white/58 transition hover:text-white"
          >
            {link.label}

            <ArrowUpRight className="h-3.5 w-3.5 text-white/25 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#F5A623]" />
          </Link>
        ))}
      </div>
    </div>
  );
}
