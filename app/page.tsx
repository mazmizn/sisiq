"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Atom,
  BatteryCharging,
  BrainCircuit,
  Droplets,
  FlaskConical,
  Leaf,
  Menu,
  Microscope,
  Network,
  Recycle,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ProductShowcase } from "@/components/ProductShowcase";
import { SisiqBrand } from "@/components/SisiqBrand";
import { SisiqWaves } from "@/components/SisiqWaves";
import { useLanguage } from "@/components/LanguageProvider";
import { BASE_PATH } from "@/lib/auth-urls";

const sectionIds = [
  "home",
  "about",
  "technology",
  "material",
  "sustainability",
  "contact",
] as const;

const aboutIcons = [Recycle, FlaskConical, BrainCircuit, Leaf];
const technologyIcons = [FlaskConical, Sparkles, Atom];
const sustainabilityIcons = [Recycle, Droplets, Microscope, Network];

export default function CorporateHomePage() {
  const { text } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("home");
  const shouldReduceMotion = useReducedMotion();

  const navigation = [
    { href: "#home", label: text.navHome },
    { href: "#about", label: text.navAbout },
    { href: "#technology", label: text.navTechnology },
    { href: "#material", label: text.navMaterials },
    { href: "#sustainability", label: text.navSustainability },
    { href: "#contact", label: text.navContact },
  ];

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 8);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSections = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visibleSections[0]) {
          setActiveSection(visibleSections[0].target.id);
        }
      },
      { rootMargin: "-18% 0px -65% 0px", threshold: [0.1, 0.25, 0.5] },
    );
    sectionIds.forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="corporate-page">
      <header
        className={`site-navbar sticky top-0 z-50 border-b border-sisiq-slate-200/80 backdrop-blur-lg ${
          isScrolled ? "bg-white/98 shadow-sm shadow-sisiq-navy-950/10" : "bg-white/95"
        }`}
      >
        <div className="mx-auto flex min-h-12 max-w-[1440px] items-center justify-between gap-5 px-4 sm:px-6">
          <Link href="#home" aria-label="SISIQ home" onClick={closeMenu}>
            <SisiqBrand compact />
          </Link>

          <nav className="hidden items-center gap-5 xl:flex" aria-label="Main navigation">
            {navigation.map((item) => {
              const isActive = activeSection === item.href.slice(1);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "location" : undefined}
                  className={`relative whitespace-nowrap text-[11px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sisiq-blue-700 ${
                    isActive
                      ? "font-semibold text-sisiq-blue-700"
                      : "font-medium text-sisiq-slate-600 hover:text-sisiq-blue-700"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="hidden items-center gap-3 xl:flex">
            <LanguageSwitcher />
            <Link
              href="/login"
              className="inline-flex min-h-8 items-center gap-2 rounded-full bg-sisiq-blue-700 px-4 text-[11px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-sisiq-blue-800 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sisiq-blue-700 active:translate-y-0"
            >
              {text.signIn}
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>

          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-sisiq-slate-200 text-sisiq-navy-950 transition-colors hover:bg-sisiq-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sisiq-blue-700 xl:hidden"
            aria-label={menuOpen ? text.closeMenu : text.mobileMenu}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {menuOpen && (
          <nav
            className="absolute inset-x-0 top-full flex flex-col gap-1 border-b border-sisiq-slate-200 bg-white px-4 py-4 shadow-lg xl:hidden"
            aria-label={text.mobileMenu}
          >
            {navigation.map((item) => {
              const isActive = activeSection === item.href.slice(1);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={closeMenu}
                  aria-current={isActive ? "location" : undefined}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-200 ${
                    isActive
                      ? "bg-sisiq-blue-700/5 text-sisiq-blue-700"
                      : "text-sisiq-slate-800 hover:bg-sisiq-slate-100"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
            <div className="mt-2 flex items-center justify-between gap-4 border-t border-sisiq-slate-200 pt-3">
              <LanguageSwitcher />
              <Link
                href="/login"
                onClick={closeMenu}
                className="rounded-full bg-sisiq-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-sisiq-blue-800 active:scale-[0.98]"
              >
                {text.signIn}
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main>
        <section
          id="home"
          className="hero-wave relative isolate scroll-mt-12 overflow-hidden text-white"
        >
          <SisiqWaves variant="hero" className="z-0" />
          <div className="relative z-10 mx-auto grid min-h-[410px] max-w-[1440px] items-center gap-7 px-4 py-10 sm:px-6 md:grid-cols-[1.2fr_0.8fr] md:gap-6 md:py-12">
            <motion.div
              className="relative z-10 max-w-2xl"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.65,
                ease: "easeOut",
              }}
            >
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-sisiq-cyan-400/80 bg-sisiq-navy-950/45 px-3 py-1.5 text-[9px] font-semibold tracking-[0.2em] text-white sm:text-[10px]">
                <span className="h-1.5 w-1.5 rounded-full bg-sisiq-cyan-400" />
                {text.heroEyebrow}
              </p>
              <h1 className="max-w-[620px] text-[32px] font-semibold leading-[1.12] tracking-tight sm:text-4xl xl:text-[46px]">
                {text.heroTitle}
              </h1>
              <p className="mt-4 max-w-[640px] text-[11px] leading-[1.7] text-white/90 sm:text-xs">
                {text.heroDescription}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <a
                  href="#technology"
                  className="inline-flex min-h-9 items-center justify-center gap-2 rounded-full border border-sisiq-cyan-400 px-4 text-[10px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-sisiq-cyan-400/15 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-0"
                >
                  {text.heroPrimary}
                  <ArrowDown className="h-3 w-3" aria-hidden="true" />
                </a>
                <Link
                  href="/login"
                  className="inline-flex min-h-9 items-center justify-center gap-2 rounded-full bg-sisiq-slate-50 px-4 text-[10px] font-semibold text-sisiq-navy-950 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-0"
                >
                  <Sparkles className="h-3 w-3 text-sisiq-blue-700" aria-hidden="true" />
                  {text.heroSecondary}
                </Link>
              </div>
              <p className="mt-4 inline-flex max-w-full rounded-full bg-sisiq-navy-950/45 px-3 py-1.5 font-mono text-[8px] leading-4 text-white/90 sm:text-[9px]">
                {text.heroNote}
              </p>
            </motion.div>

            <motion.div
              className="mx-auto w-full max-w-[390px]"
              initial={{ opacity: 0, scale: 0.97, x: 14 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.72,
                delay: shouldReduceMotion ? 0 : 0.12,
                ease: "easeOut",
              }}
            >
              <ProductShowcase
                title={text.heroProductTitle}
                description={text.heroProductDescription}
                stage={text.stageBadge}
                imageAlt={text.productImageAlt}
              />
            </motion.div>
          </div>
        </section>

        <section id="about" className="scroll-mt-14 bg-white px-4 py-12 sm:px-6 lg:py-16">
          <div className="mx-auto grid max-w-[1440px] items-center gap-7 md:grid-cols-[1fr_1fr] md:gap-5 xl:gap-8">
            <Reveal reduced={shouldReduceMotion}>
              <div className="relative aspect-[1.48] overflow-hidden rounded-xl border border-sisiq-blue-700/15 bg-sisiq-slate-100 p-1 shadow-sm">
                <Image
                  src={`${BASE_PATH}/sisiq-research-placeholder.svg`}
                  alt={text.researchImageAlt}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="rounded-lg object-cover"
                />
              </div>
            </Reveal>

            <Reveal reduced={shouldReduceMotion}>
              <p className="text-[9px] font-semibold tracking-[0.2em] text-sisiq-blue-700">
                {text.aboutEyebrow}
              </p>
              <h2 className="mt-2 max-w-xl text-[24px] font-semibold leading-[1.15] tracking-tight text-sisiq-navy-950 sm:text-[28px]">
                {text.aboutTitle}
              </h2>
              <p className="mt-2.5 text-[10px] leading-[1.65] text-sisiq-slate-600 sm:text-[11px]">
                {text.aboutDescription}
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {text.aboutItems.map((item, index) => {
                  const Icon = aboutIcons[index];
                  return (
                    <Reveal
                      key={item.title}
                      className="h-full"
                      reduced={shouldReduceMotion}
                      delay={index * 0.06}
                    >
                      <article className="h-full min-h-[86px] rounded-lg border border-sisiq-blue-700/10 bg-[#E5F4FF] p-2.5 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-sisiq-blue-700/30 hover:shadow-md">
                        <Icon className="h-3.5 w-3.5 text-sisiq-blue-700" aria-hidden="true" />
                        <h3 className="mt-1 text-[9px] font-semibold leading-4 text-sisiq-navy-950 sm:text-[10px]">
                          {item.title}
                        </h3>
                        <p className="mt-0.5 text-[8px] leading-[1.45] text-sisiq-slate-600 sm:text-[9px]">
                          {item.description}
                        </p>
                      </article>
                    </Reveal>
                  );
                })}
              </div>
            </Reveal>
          </div>
        </section>

        <section
          id="technology"
          className="scroll-mt-14 bg-[#E7F5FF] px-4 py-12 sm:px-6 lg:py-16"
        >
          <div className="mx-auto max-w-[1440px]">
            <Reveal className="max-w-2xl" reduced={shouldReduceMotion}>
              <p className="text-[9px] font-semibold tracking-[0.2em] text-sisiq-blue-700">
                {text.technologyEyebrow}
              </p>
              <h2 className="mt-2 text-[24px] font-semibold leading-tight tracking-tight text-sisiq-navy-950 sm:text-[28px]">
                {text.technologyTitle}
              </h2>
              <p className="mt-2 max-w-2xl text-[10px] leading-[1.6] text-sisiq-slate-600 sm:text-[11px]">
                {text.technologyDescription}
              </p>
            </Reveal>

            <div className="mt-6 grid gap-3 md:grid-cols-3">
              {text.technologyCards.map((item, index) => {
                const Icon = technologyIcons[index];
                return (
                  <Reveal
                    key={item.title}
                    className="h-full"
                    reduced={shouldReduceMotion}
                    delay={index * 0.08}
                  >
                    <article className="flex h-full min-h-[160px] flex-col rounded-xl border border-sisiq-blue-700/15 bg-white p-4 shadow-[0_3px_12px_rgba(8,38,74,0.04)] transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-sisiq-blue-700/30 hover:shadow-lg">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#E3F3FF] text-sisiq-blue-700">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <h3 className="mt-2.5 text-[13px] font-semibold text-sisiq-navy-950">
                        {item.title}
                      </h3>
                      <p className="mt-1 flex-1 text-[9px] leading-[1.55] text-sisiq-slate-600 sm:text-[10px]">
                        {item.description}
                      </p>
                      <p className="mt-3 font-mono text-[8px] tracking-wide text-sisiq-blue-700">
                        {item.technicalLabel}
                      </p>
                    </article>
                  </Reveal>
                );
              })}
            </div>

            <Link
              href="/login"
              className="mt-5 inline-flex min-h-8 items-center gap-2 rounded-full bg-sisiq-blue-700 px-4 text-[9px] font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-sisiq-blue-800 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sisiq-blue-700 active:translate-y-0"
            >
              {text.technologyCta}
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section
          id="material"
          className="scroll-mt-14 material-section relative isolate overflow-hidden px-4 py-12 text-white sm:px-6 lg:py-16"
        >
          <div className="mx-auto grid max-w-[1440px] items-center gap-7 md:grid-cols-[1fr_1fr] md:gap-8">
            <Reveal reduced={shouldReduceMotion}>
              <p className="text-[9px] font-semibold tracking-[0.2em] text-sisiq-cyan-400">
                {text.materialsEyebrow}
              </p>
              <h2 className="mt-2 text-[24px] font-semibold leading-tight tracking-tight sm:text-[28px]">
                {text.materialsTitle}
              </h2>
              <p className="mt-2.5 max-w-xl text-[10px] leading-[1.65] text-white/90 sm:text-[11px]">
                {text.materialsDescription}
              </p>
              <ul className="mt-4 space-y-2">
                {text.materialCharacteristics.map((characteristic) => (
                  <li
                    key={characteristic}
                    className="flex items-start gap-2 text-[9px] leading-[1.45] text-white/95 sm:text-[10px]"
                  >
                    <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-sisiq-cyan-400" aria-hidden="true" />
                    <span>{characteristic}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 rounded-lg border border-sisiq-cyan-400/70 bg-sisiq-navy-950/35 p-3 text-[8px] leading-[1.5] text-white/90 sm:text-[9px]">
                {text.materialsResearchNotice}
              </p>
            </Reveal>

            <Reveal reduced={shouldReduceMotion}>
              <ProductShowcase
                title={text.heroProductTitle}
                description={text.heroProductDescription}
                stage={text.stageBadge}
                imageAlt={text.productImageAlt}
                variant="material"
              />
            </Reveal>
          </div>
        </section>

        <section
          id="sustainability"
          className="scroll-mt-14 bg-white px-4 py-12 sm:px-6 lg:py-16"
        >
          <div className="mx-auto max-w-[1440px]">
            <Reveal reduced={shouldReduceMotion}>
              <p className="text-[9px] font-semibold tracking-[0.2em] text-sisiq-blue-700">
                {text.sustainabilityEyebrow}
              </p>
              <h2 className="mt-2 text-[24px] font-semibold leading-tight tracking-tight text-sisiq-navy-950 sm:text-[28px]">
                {text.sustainabilityTitle}
              </h2>
              <p className="mt-2 max-w-3xl text-[10px] leading-[1.6] text-sisiq-slate-600 sm:text-[11px]">
                {text.sustainabilityDescription}
              </p>
            </Reveal>
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2 md:grid-cols-4">
              {text.sustainabilityCards.map((item, index) => {
                const Icon = sustainabilityIcons[index];
                return (
                  <Reveal
                    key={item.title}
                    className="h-full"
                    reduced={shouldReduceMotion}
                    delay={index * 0.06}
                  >
                    <article className="h-full min-h-[116px] rounded-xl border border-sisiq-blue-700/10 bg-[#E7F5FF] p-3 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-sisiq-blue-700/30 hover:shadow-md">
                      <Icon className="h-3.5 w-3.5 text-sisiq-blue-700" aria-hidden="true" />
                      <h3 className="mt-2 text-[10px] font-semibold leading-4 text-sisiq-navy-950">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[8px] leading-[1.5] text-sisiq-slate-600 sm:text-[9px]">
                        {item.description}
                      </p>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-[#E7F5FF] px-4 py-10 sm:px-6 lg:py-12">
          <Reveal className="mx-auto max-w-[1440px]" reduced={shouldReduceMotion}>
            <div className="cta-panel flex flex-col items-start justify-between gap-5 rounded-2xl px-6 py-7 text-white shadow-[0_8px_24px_rgba(8,38,74,0.16)] sm:px-8 sm:py-8 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <p className="text-[9px] font-semibold tracking-[0.2em] text-sisiq-cyan-400">
                  {text.ctaEyebrow}
                </p>
                <h2 className="mt-2 text-[22px] font-semibold leading-tight tracking-tight sm:text-[27px]">
                  {text.ctaTitle}
                </h2>
                <p className="mt-2 max-w-2xl text-[10px] leading-[1.6] text-white/85 sm:text-[11px]">
                  {text.ctaDescription}
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full bg-[#E8F7FF] px-5 text-[10px] font-semibold text-sisiq-navy-950 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-0"
              >
                {text.getStarted}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </section>
      </main>

      <footer id="contact" className="scroll-mt-12 bg-[#082563] px-4 py-6 text-white sm:px-6">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
            <div>
              <SisiqBrand inverse compact />
              <p className="mt-2 max-w-sm text-[9px] leading-4 text-white/65">
                {text.footerDisclaimer}
              </p>
            </div>
            <nav className="flex flex-wrap gap-x-4 gap-y-2 text-[9px] text-white/75" aria-label="Footer navigation">
              <a href="#about" className="transition-colors hover:text-sisiq-cyan-400">{text.navAbout}</a>
              <a href="#technology" className="transition-colors hover:text-sisiq-cyan-400">{text.navTechnology}</a>
              <a href="#material" className="transition-colors hover:text-sisiq-cyan-400">{text.navMaterials}</a>
              <a href="#sustainability" className="transition-colors hover:text-sisiq-cyan-400">{text.navSustainability}</a>
              <a href="#contact" className="transition-colors hover:text-sisiq-cyan-400">{text.navContact}</a>
              <Link href="/login" className="font-semibold text-sisiq-cyan-400 transition-colors hover:text-white">
                {text.footerPlatform}
              </Link>
            </nav>
          </div>
          <div className="mt-5 flex flex-col gap-2 border-t border-white/15 pt-3 text-[8px] text-white/60 sm:flex-row sm:items-center sm:justify-between">
            <span>{text.footerCopyright}</span>
            <span className="inline-flex items-center gap-1">
              <BatteryCharging className="h-3 w-3 text-sisiq-cyan-400" aria-hidden="true" />
              {text.footerDisclaimer}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Reveal({
  children,
  className,
  reduced,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  reduced?: boolean | null;
  delay?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{
        duration: reduced ? 0 : 0.55,
        delay: reduced ? 0 : delay,
        ease: "easeOut",
      }}
    >
      {children}
    </motion.div>
  );
}
