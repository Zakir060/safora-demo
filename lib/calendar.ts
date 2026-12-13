// Some browsers bundle only numeric month names for az-AZ.
const months = [
  "yanvar",
  "fevral",
  "mart",
  "aprel",
  "may",
  "iyun",
  "iyul",
  "avqust",
  "sentyabr",
  "oktyabr",
  "noyabr",
  "dekabr",
];
const weekdays = [
  "bazar",
  "bazar ertəsi",
  "çərşənbə axşamı",
  "çərşənbə",
  "cümə axşamı",
  "cümə",
  "şənbə",
];
const shortWeekdays = ["B.", "B.e.", "Ç.a.", "Ç.", "C.a.", "C.", "Ş."];
type DateStyle = "record" | "long" | "weekday" | "monthDay";
const options: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  record: { day: "numeric", month: "short", year: "numeric" },
  long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  weekday: { weekday: "short" },
  monthDay: { day: "numeric", month: "short" },
};
export function formatCalendarDate(
  date: Date,
  lang: "en" | "az",
  style: DateStyle = "record",
) {
  if (lang === "en") return date.toLocaleDateString("en-GB", options[style]);
  if (style === "weekday") return shortWeekdays[date.getDay()];
  const dayMonth = date.getDate() + " " + months[date.getMonth()];
  if (style === "monthDay") return dayMonth;
  const fullDate = dayMonth + " " + date.getFullYear();
  return style === "long"
    ? fullDate + ", " + weekdays[date.getDay()]
    : fullDate;
}
