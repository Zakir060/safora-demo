"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect } from "react";
import { AreaChart, Area, CartesianGrid, ResponsiveContainer } from "recharts";
import {
  Boxes,
  Thermometer,
  SquareCheckBig,
  Truck,
  ChartNoAxesCombined,
  ShieldCheck,
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  ClipboardCheck,
  BellRing,
  Camera,
  Building2,
  History,
  FileText,
  LayoutDashboard,
  Check,
  Activity,
} from "lucide-react";
import { LanguageSwitch, useLanguage } from "./Language";
import { Pill } from "./UI";

const features = [
  {
    title: "Inventory tracking",
    desc: "Trace batches, stock movements, and upcoming expiration dates across branches.",
    icon: Boxes,
  },
  {
    title: "Equipment monitoring",
    desc: "Record temperatures and maintenance for equipment linked to stored products.",
    icon: Thermometer,
  },
  {
    title: "Employee tasks",
    desc: "Assign corrective work, review evidence, and retain follow-up measurements.",
    icon: SquareCheckBig,
  },
  {
    title: "Supplier management",
    desc: "Register deliveries, document rejections, and receive accepted batches into inventory.",
    icon: Truck,
  },
  {
    title: "Analytics and reports",
    desc: "Compare branch trends and print reports from the same local records.",
    icon: ChartNoAxesCombined,
  },

  {
    title: "Digital inspections",
    desc: "Record daily checks for temperature, deliveries, cleanliness, and hygiene.",
    icon: ClipboardCheck,
  },
  {
    title: "In-app alerts",
    desc: "See which check failed, who reported it, and which branch needs attention.",
    icon: BellRing,
  },
  {
    title: "Photo evidence",
    desc: "Keep a photo alongside the original inspection record.",
    icon: Camera,
  },
  {
    title: "Branch management",
    desc: "Compare branch compliance, latest inspections, and open issues.",
    icon: Building2,
  },
  {
    title: "Inspection history",
    desc: "Find records by branch, date, result, or alert status.",
    icon: History,
  },
  {
    title: "Digital reports",
    desc: "Print an individual report or export filtered records to CSV.",
    icon: FileText,
  },
];
const steps = [
  [
    "Complete the inspection",
    "An employee selects a branch and records the daily checks.",
  ],
  [
    "Identify a problem",
    "SAFORA flags results that fall outside the configured checks.",
  ],
  [
    "Review the alert",
    "The manager receives an in-app alert linked to the inspection.",
  ],
  [
    "Record the resolution",
    "The manager records a corrective action. The inspection and resolution stay in history.",
  ],
];
function Brand() {
  return (
    <span className="public-brand">
      <ShieldCheck aria-hidden="true" strokeWidth={2.3} /> SAFORA
    </span>
  );
}
function Preview() {
  const { t, percent, num } = useLanguage();
  const series = [7, 6, 9, 7, 10, 6, 10].map((passed, k) => ({
    passed,
    failed: [1, 0, 1, 0, 1, 2, 2][k],
  }));
  return (
    <figure className="preview-stage" aria-label={t("Dashboard preview")}>
      <div className="preview-orbit" aria-hidden="true" />
      <div className="product-preview">
        <div className="preview-chrome">
          <span className="window-dots">
            <i />
            <i />
            <i />
          </span>
          <span>
            <ShieldCheck size={11} />
            SAFORA
          </span>
          <span className="window-edge" />
        </div>
        <div className="preview-body">
          <aside aria-hidden="true">
            <ShieldCheck />
            <i />
            <LayoutDashboard />
            <ClipboardCheck />
            <BellRing />
            <Building2 />
          </aside>
          <div className="preview-main">
            <div className="preview-heading">
              <span>{t("Food safety overview")}</span>
              <Activity size={14} />
            </div>
            <div className="preview-metrics">
              {[
                ["Total branches", num(3)],
                ["Today’s inspections", num(12)],
                ["Compliance rate", percent(90)],
              ].map(([label, n]) => (
                <div key={label}>
                  <small>{t(label)}</small>
                  <b>{n}</b>
                </div>
              ))}
            </div>
            <div className="preview-chart">
              <strong>{t("Inspection activity")}</strong>
              <div aria-hidden="true">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <AreaChart
                    data={series}
                    margin={{ left: 0, right: 0, top: 5, bottom: 1 }}
                    accessibilityLayer={false}
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="#dfebe7"
                      strokeDasharray="3 4"
                    />
                    <Area
                      type="monotone"
                      dataKey="passed"
                      stroke="#169775"
                      strokeWidth={2.6}
                      fill="#e6f5ed"
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="failed"
                      stroke="#d99472"
                      strokeDasharray="4 4"
                      fill="transparent"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="preview-record">
              <span>{t("City Center")}</span>
              <Pill value="Passed" />
            </div>
          </div>
        </div>
      </div>
      <figcaption>
        <span className="preview-check">
          <Check size={15} />
        </span>
        <span>
          <strong>{t("Inspection submitted")}</strong>
          <small>{t("Baku — City Center")}</small>
        </span>
      </figcaption>
    </figure>
  );
}
export default function Landing() {
  const { t } = useLanguage();
  useEffect(() => {
    document.title = "SAFORA | " + t("Food safety management");
    // Preserve bookmarks from the original single-page demo.
    const hash = window.location.hash;
    if (
      /^#(dashboard|employee|inspect|history|alerts|branches|settings)$/.test(
        hash,
      )
    )
      window.location.replace("/demo" + hash);
  }, [t]);
  return (
    <div className="public-site">
      <header className="public-header">
        <div className="public-wrap">
          <a href="#top" aria-label="SAFORA">
            <Brand />
          </a>
          <nav>
            <a href="#features">{t("Features")}</a>
            <a href="#workflow">{t("How It Works")}</a>
          </nav>
          <LanguageSwitch />
          <Link href="/demo" className="public-demo">
            {t("Explore Live Demo")}
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </header>
      <main id="top">
        <section className="public-hero">
          <div className="hero-mesh" aria-hidden="true" />
          <div className="public-wrap">
            <div className="public-hero-copy">
              <div className="public-kicker">
                <span />
                {t("Food safety management")}
              </div>
              <h1>
                {t("Safer food.")} <em>{t("Smarter control.")}</em>
              </h1>
              <p>
                {t(
                  "Digital food safety inspections, instant in-app alerts, and centralized branch management. All in one simple platform.",
                )}
              </p>
              <div className="public-hero-actions">
                <Link className="public-demo" href="/demo">
                  {t("Explore Live Demo")}
                  <ArrowRight size={17} />
                </Link>
                <a href="#workflow">
                  {t("How It Works")}
                  <ArrowDown size={14} />
                </a>
              </div>
            </div>
            <Preview />
          </div>
        </section>
        <section className="public-problem public-wrap">
          <div className="kitchen-photo">
            <Image
              src="/kitchen-inspection.webp"
              alt=""
              width={850}
              height={550}
              sizes="(max-width: 700px) 95vw, 44vw"
            />
          </div>
          <div className="problem-copy">
            <div className="section-mark" />
            <h2>{t("The limits of paper inspections")}</h2>
            <p>
              {t(
                "Paper checklists scatter a branch’s records. Missing pages and incorrect entries can delay the discovery of a problem.",
              )}
            </p>
            <p>
              {t(
                "Across several branches, managers have to collect folders, compare entries, and find supporting evidence before an inspection.",
              )}
            </p>
          </div>
        </section>
        <section id="features" className="feature-section">
          <div className="public-wrap">
            <h2>{t("Features")}</h2>
            <div className="feature-grid">
              {features.map(({ title, desc, icon: Icon }) => (
                <article key={title}>
                  <span>
                    <Icon size={21} />
                  </span>
                  <h3>{t(title)}</h3>
                  <p>{t(desc)}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section id="workflow" className="public-wrap workflow-section">
          <h2>{t("How It Works")}</h2>
          <ol>
            {steps.map(([title, desc], index) => (
              <li key={title}>
                <span>{String(index + 1).padStart(2, "0")}</span>
                <h3>{t(title)}</h3>
                <p>{t(desc)}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <footer className="public-footer">
        <div className="public-wrap">
          <div>
            <Brand />
            <p>{t("A local workspace for daily food safety inspections.")}</p>
          </div>
          <nav>
            <a href="#features">{t("Features")}</a>
            <a href="#workflow">{t("How It Works")}</a>
            <Link href="/demo">{t("Explore Live Demo")}</Link>
          </nav>
          <small>{t("University project prototype")}</small>
        </div>
      </footer>
    </div>
  );
}
