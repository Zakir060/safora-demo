import {
  Thermometer,
  Sparkles,
  PackageCheck,
  Truck,
  UserCheck,
  Camera,
  ClipboardCheck,
  CheckCircle2,
  CircleAlert,
  Bell,
} from "lucide-react";
import { Data, dayKey, passed } from "@/lib/demo";
import { useLanguage } from "./Language";

export function EmployeeActivity({
  data,
  branch,
}: {
  data: Data;
  branch: string;
}) {
  const { t, num } = useLanguage();
  const today = dayKey(new Date()),
    all = data.inspections.filter((i) => i.branch === branch);
  const rows = all.filter((i) => dayKey(new Date(i.date)) === today),
    ids = new Set(all.map((i) => i.id));
  const good = rows.filter(passed).length;
  const stats = [
    {
      label: "Today’s inspections",
      value: rows.length,
      icon: ClipboardCheck,
      color: "blue",
    },
    {
      label: "Passed inspections",
      value: good,
      icon: CheckCircle2,
      color: "mint",
    },
    {
      label: "Failed inspections",
      value: rows.length - good,
      icon: CircleAlert,
      color: "peach",
    },
    {
      label: "Open alerts",
      value: data.alerts.filter(
        (a) => (ids.has(a.inspection) || a.branch === branch) && !a.resolvedAt,
      ).length,
      icon: Bell,
      color: "lilac",
    },
  ];
  return (
    <section className="panel employee-stats">
      <h2>{t("Today at this branch")}</h2>
      <div>
        {stats.map(({ label, value, icon: Icon, color }) => (
          <article key={label}>
            <span className={"icon-tile " + color}>
              <Icon size={16} />
            </span>
            <strong>{num(value)}</strong>
            <small>{t(label)}</small>
          </article>
        ))}
      </div>
    </section>
  );
}
export function EmployeeCategories() {
  const { t } = useLanguage();
  const categories = [
    {
      title: "Refrigerator temperature",
      description: "Record the refrigerator reading in °C.",
      icon: Thermometer,
    },
    {
      title: "Kitchen cleanliness",
      description: "Check work surfaces and preparation areas.",
      icon: Sparkles,
    },
    {
      title: "Product expiration",
      description: "Review use-by dates on stored products.",
      icon: PackageCheck,
    },
    {
      title: "Food delivery",
      description: "Inspect deliveries as they arrive.",
      icon: Truck,
    },
    {
      title: "Employee hygiene",
      description: "Check staff hygiene during food preparation.",
      icon: UserCheck,
    },
    {
      title: "Photo evidence",
      description: "Attach a photo to document your observation.",
      icon: Camera,
    },
  ];
  return (
    <section className="employee-categories">
      <h2>{t("Inspection categories")}</h2>
      <div>
        {categories.map(({ title, description, icon: Icon }) => (
          <article key={title} className="panel">
            <Icon size={18} />
            <h3>{t(title)}</h3>
            <p>{t(description)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
