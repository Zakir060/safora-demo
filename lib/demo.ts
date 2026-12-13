import {
  initialOperations,
  reconcile,
  type Ops,
  type Answer,
} from "./operations";
export const branches = [
  "Baku — City Center",
  "Baku — White City",
  "Baku — Ganjlik",
] as const;
export const employees = [
  "Leyla Aliyeva",
  "Murad Hasanov",
  "Aysel Karimova",
  "Rashad Mammadov",
  "Nigar Suleymanova",
  "Elvin Abbasov",
];
export const checks = [
  ["Kitchen cleanliness", "Clean", "Needs Attention"],
  ["Product expiration", "Valid", "Expired Products Found"],
  ["Food delivery", "Accepted", "Problem Detected"],
  ["Employee hygiene", "Compliant", "Non-compliant"],
] as const;
export const alertTypes = {
  expiredStock: {
    severity: "critical",
    title: "Expired inventory",
    description: "The recorded batch expiration date has passed.",
  },
  expiringStock: {
    severity: "warning",
    title: "Upcoming expiration",
    description: "The batch expires within the configured warning period.",
  },
  maintenance: {
    severity: "warning",
    title: "Overdue maintenance",
    description: "The scheduled maintenance date has passed.",
  },
  equipmentTemperature: {
    severity: "critical",
    title: "Equipment temperature",
    description:
      "The manual reading is outside the configured equipment range.",
  },
  rejection: {
    severity: "warning",
    title: "Rejected delivery",
    description: "The delivery was rejected during receiving.",
  },
  checklist: {
    severity: "warning",
    title: "Checklist exception",
    description: "A checklist answer met its configured failure condition.",
  },
  temperature: {
    severity: "critical",
    title: "Refrigerator temperature",
    description: "A reading of {temp}°C falls outside the demo range of 0–5°C.",
  },
  cleanliness: {
    severity: "low",
    title: "Kitchen cleanliness",
    description: "The kitchen needs additional cleaning.",
  },
  expiration: {
    severity: "critical",
    title: "Expired products found",
    description: "Expired products were identified during the inspection.",
  },
  delivery: {
    severity: "warning",
    title: "Food delivery issue",
    description: "The employee reported a problem with the delivery.",
  },
  hygiene: {
    severity: "warning",
    title: "Employee hygiene",
    description: "The employee hygiene check requires corrective action.",
  },
} as const;
export type AlertKind = keyof typeof alertTypes;
export const checkKinds = [
  "cleanliness",
  "expiration",
  "delivery",
  "hygiene",
] as const;
export const severityLabels = {
  critical: "Critical",
  warning: "Warning",
  low: "Low",
} as const;
type Severity = keyof typeof severityLabels;
export type Inspection = {
  id: string;
  branch: string;
  employee: string;
  date: string;
  temperature: number | null;
  checks: boolean[];
  notes: string;
  photo?: string;
  employeeId?: string;
  equipment?: string;
  snapshot?: { id: string; name: string; sample?: boolean; answers: Answer[] };
};
export type Alert = {
  id: string;
  inspection: string;
  kind?: AlertKind;
  // Existing v1 alerts carry a title, description, and capitalized severity.
  title?: string;
  description?: string;
  severity: Severity | Capitalize<Severity>;
  sampleAction?: boolean;
  condition?: string;
  ended?: boolean;
  ref?: string;
  source?: string;
  branch?: string;
  created?: string;
  caption?: string;
  equipment?: string;
  affected?: { id: string; name: string; batch: string }[];
  limits?: [number, number];
  measurement?: number;
  timeline?: { date: string; label: string; detail: string; by: string }[];
  action?: string;
  resolvedAt?: string;
};
export type Data = {
  version: 2;
  ops: Ops;
  inspections: Inspection[];
  alerts: Alert[];
};
export const storageKey = "safora-workspace-v1";
export const tempOK = (n: number | null) => n !== null && n >= 0 && n <= 5;
export const passed = (i: Inspection) =>
  i.snapshot
    ? i.snapshot.answers.every((a) => !a.failed)
    : tempOK(i.temperature) && i.checks.every(Boolean);
export const shortBranch = (s: string) => s.split(" — ")[1] || s;
export const dayKey = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const dayAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};
export const compliance = (items: Inspection[]) =>
  items.length
    ? Math.round((items.filter(passed).length / items.length) * 100)
    : 0;
export const alertState = (alerts: Alert[], id: string) => {
  const related = alerts.filter((a) => a.inspection === id);
  return related.some((a) => !a.resolvedAt)
    ? "Open"
    : related.length
      ? "Resolved"
      : "None";
};
export function alertKind(a: Alert): AlertKind {
  if (a.kind) return a.kind;
  const suffix = a.id.slice(a.inspection.length + 1);
  return suffix === "temp"
    ? "temperature"
    : (checkKinds[Number(suffix)] ?? "temperature");
}
export function severityLabel(a: Alert) {
  return severityLabels[a.severity.toLowerCase() as Severity];
}
export function createAlerts(i: Inspection): Alert[] {
  const failed: AlertKind[] = tempOK(i.temperature) ? [] : ["temperature"];
  checkKinds.forEach((kind, index) => {
    if (!i.checks[index]) failed.push(kind);
  });
  return failed.map((kind) => ({
    id: i.id + "-" + kind,
    inspection: i.id,
    kind,
    severity: alertTypes[kind].severity,
  }));
}
export function seed(): Data {
  const inspections: Inspection[] = [],
    alerts: Alert[] = [];
  const counts = [4, 5, 4, 6, 4, 5, 6, 8, 6, 10, 7, 11, 8, 12];
  const now = new Date();
  counts.forEach((count, d) => {
    for (let j = 0; j < count; j++) {
      const date = dayAgo(counts.length - d - 1);
      const end =
        d === counts.length - 1
          ? now.getHours() * 60 + now.getMinutes()
          : 18 * 60;
      const start = Math.min(7 * 60, Math.floor(end / 2));
      const minutes =
        start + Math.floor(((end - start) * (j + 1)) / (count + 1));
      date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
      const n = inspections.length,
        i: Inspection = {
          id: "INS-" + (1001 + n),
          branch: branches[(n + 1) % 3],
          employee: employees[(n + d) % 6],
          date: date.toISOString(),
          temperature: [2.5, 3.2, 4.1, 1.8, 3.6][n % 5],
          checks: [true, true, true, true],
          notes: "",
        };
      const open =
        (d === 13 && j === 10) ||
        (d === 13 && j === 7) ||
        (d === 12 && j === 6);
      if (open) i.branch = branches[d === 12 ? 2 : j === 10 ? 0 : 1];
      if (open || (j === 2 && [1, 3, 5, 7, 9, 11, 12].includes(d))) {
        if ((d === 13 && j === 10) || d === 5) i.temperature = 8.4;
        else if (d === 13 || d === 3) i.checks[2] = false;
        else i.checks[0] = false;
        createAlerts(i).forEach((a) =>
          alerts.push(
            open
              ? a
              : {
                  ...a,
                  sampleAction: true,
                  action: !tempOK(i.temperature)
                    ? "Refrigerator adjusted and temperature rechecked."
                    : i.checks[0]
                      ? "Delivery reviewed with the supplier."
                      : "Work surfaces cleaned and rechecked.",
                  resolvedAt: new Date(date.getTime() + 1800000).toISOString(),
                },
          ),
        );
      }
      inspections.push(i);
    }
  });
  return reconcile({
    version: 2,
    ops: initialOperations(),
    inspections: inspections.reverse(),
    alerts: alerts.reverse(),
  });
}
export function migrate(raw: unknown): Data {
  if (!raw || typeof raw !== "object") throw Error("Invalid workspace");
  const d = raw as Data & { version: number };
  if (!Array.isArray(d.inspections) || !Array.isArray(d.alerts))
    throw Error("Invalid workspace");
  if (Number(d.version) === 1)
    return reconcile({ ...d, version: 2, ops: initialOperations() });
  if (d.version !== 2 || !d.ops) throw Error("Unsupported workspace");
  return d;
}
export function downloadCSV(rows: string[][], filename = "safora-inspections") {
  const quote = (s: string) =>
    '"' + (/^[=+\-@\t\r]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"';
  const url = URL.createObjectURL(
    new Blob(
      ["\uFEFF" + rows.map((r) => r.map(quote).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename + "-" + dayKey(new Date()) + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
