"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { formatCalendarDate } from "@/lib/calendar";
import az from "@/lib/az.json";
import { alertKind, alertTypes, type Alert, type Inspection } from "@/lib/demo";

type Language = "en" | "az";
const dictionary: Record<string, string> = az;
const preferenceKey = "safora-language";
function localization(lang: Language) {
  const locale = lang === "az" ? "az-AZ" : "en-GB";
  const numericLocale =
    lang === "az" && new Intl.NumberFormat(locale).format(1.5) !== "1,5"
      ? "de-DE"
      : locale;
  const number = new Intl.NumberFormat(numericLocale, {
    maximumFractionDigits: 20,
  });
  const percentage = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 0,
  });
  const clock = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  function t(key: string, values: Record<string, string | number> = {}) {
    const template =
      lang === "az" && Object.hasOwn(dictionary, key) ? dictionary[key] : key;
    return template.replace(/\{(\w+)\}/g, (match, k: string) =>
      values[k] === undefined ? match : String(values[k]),
    );
  }
  return {
    lang,
    locale,
    t,
    num: number.format,
    percent: (n: number) => percentage.format(n / 100),
    dateText: (s: string) => formatCalendarDate(new Date(s), lang),
    dateLabel: (d: Date, style: "long" | "weekday" | "monthDay") =>
      formatCalendarDate(d, lang, style),
    time: (s: string) => clock.format(new Date(s)),
    alertTitle: (a: Alert) => t(alertTypes[alertKind(a)].title),
    alertDescription: (a: Alert, i?: Inspection) =>
      a.limits
        ? t(
            "Recorded temperature: {temp}°C. Configured range: {min}–{max}°C.",
            {
              temp: number.format(a.measurement ?? i?.temperature ?? 0),
              min: number.format(a.limits[0]),
              max: number.format(a.limits[1]),
            },
          )
        : t(
            a.measurement !== undefined && alertKind(a) === "temperature"
              ? "The recorded temperature of {temp}°C is outside this checklist’s configured limit."
              : alertTypes[alertKind(a)].description,
            {
              temp: number.format(a.measurement ?? i?.temperature ?? 0),
            },
          ),
    actionText: (a: Alert) => (a.sampleAction ? t(a.action ?? "") : a.action),
  };
}
const LanguageContext = createContext<
  | (ReturnType<typeof localization> & {
      setLanguage: (lang: Language) => void;
    })
  | null
>(null);
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Language>("en");
  useEffect(() => {
    const load = () => {
      try {
        setLang(localStorage.getItem(preferenceKey) === "az" ? "az" : "en");
      } catch {
        /* English remains available with storage disabled. */
      }
    };
    const id = setTimeout(load, 0);
    const sync = (e: StorageEvent) => {
      if (!e.key || e.key === preferenceKey) load();
    };
    window.addEventListener("storage", sync);
    return () => {
      clearTimeout(id);
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const value = useMemo(
    () => ({
      ...localization(lang),
      setLanguage: (next: Language) => {
        setLang(next);
        try {
          localStorage.setItem(preferenceKey, next);
        } catch {
          /* Keep the selection for this visit. */
        }
      },
    }),
    [lang],
  );
  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("Missing LanguageProvider");
  return value;
}
export function LanguageSwitch() {
  const { lang, setLanguage, t } = useLanguage();
  return (
    <div className="language-switch" role="group" aria-label={t("Language")}>
      {(["en", "az"] as const).map((l) => (
        <button
          type="button"
          key={l}
          lang={l}
          aria-label={l === "en" ? "English" : "Azərbaycan dili"}
          aria-pressed={lang === l}
          onClick={() => setLanguage(l)}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
