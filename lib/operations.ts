import {
  branches,
  employees,
  checks,
  dayKey,
  dayAgo,
  type Data,
  type Alert,
} from "./demo";
export const today = () => dayKey(new Date());
export const offsetDate = (n: number) => dayKey(dayAgo(-n));
export const uid = (prefix: string) =>
  prefix + "-" + crypto.randomUUID().slice(0, 10);
export type LinkRef = { page: string; id: string };
export type Person = {
  id: string;
  name: string;
  branch: string;
  role: string;
  active: boolean;
  previousNames?: string[];
};
export type Vendor = {
  id: string;
  name: string;
  contact: string;
  categories: string;
  notes: string;
};
export type Movement = { date: string; delta: number; reason: string };
export type Product = {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  batch: string;
  supplier: string;
  branch: string;
  location: string;
  equipment: string;
  received: string;
  expires: string;
  minimum: number;
  notes: string;
  moves: Movement[];
  deleted?: boolean;
};
export type Reading = {
  date: string;
  value: number;
  by: string;
  inspection?: string;
  task?: string;
};
export type Machine = {
  id: string;
  name: string;
  type: string;
  branch: string;
  status: string;
  min: number;
  max: number;
  lastInspection: string;
  lastMaintenance: string;
  nextMaintenance: string;
  notes: string;
  readings: Reading[];
  maintenance: { date: string; notes: string }[];
  archived: boolean;
};
export const machineTypes = [
  "Refrigerator",
  "Freezer",
  "Oven",
  "Dishwasher",
  "Ventilation system",
];
export const cold = (m: Machine) =>
  ["Refrigerator", "Freezer"].includes(m.type);
export const readingFailed = (m: Machine) =>
  !!m.readings.length &&
  (m.readings[0].value < m.min || m.readings[0].value > m.max);
export const machineAttention = (m: Machine) =>
  !m.archived &&
  (m.status !== "Operational" ||
    readingFailed(m) ||
    m.nextMaintenance < today());
export const taskStages = [
  "To do",
  "In progress",
  "Awaiting review",
  "Completed",
] as const;
export type Task = {
  id: string;
  title: string;
  description: string;
  assignee: string;
  branch: string;
  priority: string;
  stage: (typeof taskStages)[number];
  created: string;
  due: string;
  inspection: string;
  alert: string;
  equipment: string;
  notes: string;
  photo: string;
  followup?: number;
  reviewedAt?: string;
  eventId?: string;
  previousWork?: {
    date: string;
    stage: string;
    notes: string;
    photo: string;
    followup?: number;
  }[];
};
export type Delivery = {
  id: string;
  supplier: string;
  branch: string;
  product: string;
  batch: string;
  quantity: number;
  unit: string;
  date: string;
  expires: string;
  temperature?: number;
  packaging: string;
  accepted: boolean;
  reason: string;
  photo: string;
  inventory: string;
};
export const qTypes = [
  "Yes / No",
  "Pass / Fail",
  "Numeric input",
  "Temperature input",
  "Multiple choice",
  "Text input",
  "Photo evidence",
] as const;
export type Question = {
  id: string;
  label: string;
  type: (typeof qTypes)[number];
  required: boolean;
  choices: string[];
  fail: string;
  min?: number;
  max?: number;
  sample?: boolean;
  equipmentRange?: boolean;
};
export type Answer = Question & { value: string; failed: boolean };
export type Template = {
  id: string;
  name: string;
  branches: string[];
  questions: Question[];
  archived: boolean;
  sample?: boolean;
};
export const scheduledTypes = [
  "Scheduled inspection",
  "Cleaning",
  "Scheduled task",
];
export type Schedule = {
  lastChecked?: string;
  id: string;
  title: string;
  type: string;
  branch: string;
  date: string;
  repeat: string;
  assignee: string;
};
export type Entry = LinkRef & {
  key: string;
  label: string;
  date: string;
  branch: string;
  detail: string;
};
export type Ops = {
  staff: Person[];
  products: Product[];
  machines: Machine[];
  suppliers: Vendor[];
  deliveries: Delivery[];
  tasks: Task[];
  templates: Template[];
  events: Schedule[];
  notifications: Entry[];
  activity: Entry[];
  read: string[];
  warningDays: number;
};
export const iso = () => new Date().toISOString();
export function stockStates(p: Product, days: number) {
  const states = [
    p.expires < today()
      ? "Expired"
      : p.expires <= offsetDate(days)
        ? "Expiring soon"
        : "Fresh",
  ];
  if (p.quantity === 0) states.push("Out of stock");
  else if (p.quantity <= p.minimum) states.push("Low stock");
  return states;
}
export const overdue = (t: Task) => t.stage !== "Completed" && t.due < today();
export function question(
  label: string,
  type: Question["type"],
  extra: Partial<Question> = {},
): Question {
  return {
    id: uid("Q"),
    label,
    type,
    required: true,
    choices: [],
    fail: "",
    ...extra,
  };
}
export function answerFailed(q: Question, value: string) {
  if (!value) return false;
  if (q.type === "Numeric input" || q.type === "Temperature input") {
    const n = Number(value.replace(",", "."));
    return (
      !Number.isFinite(n) ||
      (q.min !== undefined && n < q.min) ||
      (q.max !== undefined && n > q.max)
    );
  }
  return !!q.fail && value === q.fail;
}
export function initialOperations(): Ops {
  const staff = employees.map((name, n) => ({
    id: "EMP-" + (101 + n),
    name,
    branch: branches[n % 3],
    role: ["Shift supervisor", "Kitchen employee", "Chef"][n % 3],
    active: true,
  }));
  const suppliers = [
    "Caspian Fresh Foods",
    "Baku Dairy Company",
    "Absheron Growers",
    "Araz Pantry",
  ].map((name, n) => ({
    id: "SUP-" + (101 + n),
    name,
    contact:
      "orders@" + ["caspian", "bakudairy", "absheron", "araz"][n] + ".example",
    categories: ["Meat and fish", "Dairy", "Produce", "Dry goods"][n],
    notes: "",
  }));
  const machines: Machine[] = branches.flatMap((branch, b) =>
    machineTypes.map((type, n) => ({
      id: "EQ-" + (101 + b * 5 + n),
      name: type + " " + (b + 1),
      type,
      branch,
      status: "Operational",
      min: n === 1 ? -22 : 0,
      max: n === 1 ? -16 : 5,
      lastInspection: offsetDate(-1),
      lastMaintenance: offsetDate(-30),
      nextMaintenance: offsetDate(b === 1 && n === 2 ? -2 : 10 + b * 3 + n),
      notes: "",
      archived: false,
      maintenance: [{ date: offsetDate(-30), notes: "" }],
      readings:
        n < 2
          ? Array.from({ length: 7 }, (_, k) => ({
              date: dayAgo(k).toISOString(),
              value: n === 1 ? -19 + (k % 3) : 2 + ((b + k) % 3),
              by: staff[b].name,
            }))
          : [],
    })),
  );
  const catalog = [
    "Chicken breast",
    "Salmon fillet",
    "Beef mince",
    "Turkey breast",
    "Whole milk",
    "Greek yogurt",
    "Butter",
    "Feta cheese",
    "Spinach",
    "Parsley",
    "Tomatoes",
    "Carrots",
    "Rice",
    "Lentils",
    "Flour",
    "Chickpeas",
  ];
  const products: Product[] = branches.flatMap((branch, b) =>
    catalog.map((name, n) => {
      const quantity = n === 3 && b === 1 ? 0 : n === 11 ? 2 : 8 + n + b;
      return {
        id: "LOT-" + (1001 + b * 16 + n),
        name,
        category: suppliers[Math.floor(n / 4)].categories,
        quantity,
        unit: n === 4 ? "L" : "kg",
        batch: "BK-" + (451 + b * 16 + n),
        supplier: suppliers[Math.floor(n / 4)].id,
        branch,
        location: n >= 12 ? "Dry store" : "Cold store",
        equipment: n >= 12 ? "" : machines[b * 5 + (n < 3 ? 1 : 0)].id,
        received: offsetDate(-5),
        expires: offsetDate(
          n === 5 && b === 0 ? -1 : n === 1 ? b + 1 : 7 + n * 2,
        ),
        minimum: 3,
        notes: "",
        moves: [
          {
            date: dayAgo(5).toISOString(),
            delta: quantity,
            reason: "Opening balance",
          },
        ],
      };
    }),
  );
  const temp = () =>
    question("Refrigerator temperature", "Temperature input", {
      id: "temperature",
      min: 0,
      max: 5,
      sample: true,
    });
  const qs = checks.map(([label, good, bad], n) =>
    question(label, "Multiple choice", {
      id: ["cleanliness", "expiration", "delivery", "hygiene"][n],
      choices: [good, bad],
      fail: bad,
      sample: true,
    }),
  );
  const templates: Template[] = [
    ["Daily Kitchen Inspection", [temp(), ...qs]],
    ["Refrigerator Temperature Check", [temp()]],
    ["Food Delivery Inspection", [qs[2]]],
    ["Employee Hygiene Inspection", [qs[3]]],
    [
      "Closing Shift Inspection",
      [
        question("Closing checks complete", "Yes / No", {
          fail: "No",
          sample: true,
        }),
      ],
    ],
    [
      "Deep Cleaning Inspection",
      [
        qs[0],
        question("Cleaning notes", "Text input", {
          required: false,
          sample: true,
        }),
      ],
    ],
  ].map(([name, questions], n) => ({
    id: "TPL-" + (101 + n),
    name: String(name),
    branches: [...branches],
    questions: questions as Question[],
    archived: false,
    sample: true,
  }));
  const tasks: Task[] = staff.map((e, n) => ({
    id: "TASK-" + (101 + n),
    title: [
      "Review cold storage",
      "Inspect delivery area",
      "Clean preparation surfaces",
    ][n % 3],
    description: "",
    assignee: e.id,
    branch: e.branch,
    priority: n === 0 ? "High" : "Normal",
    stage: taskStages[n % 4],
    created: dayAgo(3).toISOString(),
    due: offsetDate(n - 1),
    inspection: "",
    alert: "",
    equipment: machines[(n % 3) * 5].id,
    notes: "",
    photo: "",
  }));
  const events: Schedule[] = branches.map((branch, n) => ({
    id: "EV-" + n,
    title: "Daily Kitchen Inspection",
    type: "Scheduled inspection",
    branch,
    date: offsetDate(n),
    repeat: "Weekly",
    assignee: staff[n].id,
  }));
  const deliveries: Delivery[] = products
    .filter((_, n) => n % 8 === 0)
    .map((p, n) => ({
      id: "DL-" + (101 + n),
      supplier: p.supplier,
      branch: p.branch,
      product: p.name,
      batch: p.batch,
      quantity: p.quantity,
      unit: p.unit,
      date: p.received,
      expires: p.expires,
      packaging: "Intact",
      accepted: true,
      reason: "",
      photo: "",
      inventory: p.id,
    }));
  return {
    staff,
    suppliers,
    machines,
    products,
    templates,
    tasks,
    events,
    deliveries,
    notifications: [],
    read: [],
    activity: [],
    warningDays: 3,
  };
}
export function logActivity(
  d: Data,
  label: string,
  page: string,
  id: string,
  branch: string,
  detail = "",
) {
  d.ops.activity.unshift({
    key: uid("LOG"),
    label,
    page,
    id,
    branch,
    detail,
    date: iso(),
  });
}
export function note(
  d: Data,
  key: string,
  label: string,
  page: string,
  id: string,
  branch: string,
  detail: string,
  date = iso(),
) {
  if (!d.ops.notifications.some((n) => n.key === key))
    d.ops.notifications.unshift({ key, label, page, id, branch, detail, date });
}
export function timeline(a: Alert, label: string, detail = "", by = "Manager") {
  (a.timeline ??= []).push({ date: iso(), label, detail, by });
}
export function alertInfo(d: Data, a: Alert) {
  const i = d.inspections.find((i) => i.id === a.inspection);
  return {
    branch: i?.branch ?? a.branch ?? "",
    date: i?.date ?? a.created ?? "",
    employee: i?.employee ?? "",
    i,
  };
}
export function occurs(e: Schedule, date: string) {
  if (date < e.date) return false;
  if (date === e.date) return true;
  const start = new Date(e.date + "T12:00:00"),
    end = new Date(date + "T12:00:00");
  if (e.repeat === "Daily") return true;
  if (e.repeat === "Weekly") return start.getDay() === end.getDay();
  if (e.repeat === "Monthly") {
    const last = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate();
    return end.getDate() === Math.min(start.getDate(), last);
  }
  return false;
}
export function reconcile(d: Data) {
  const o = d.ops,
    conditions = new Set<string>();
  function condition(
    kind:
      | "expiredStock"
      | "expiringStock"
      | "maintenance"
      | "equipmentTemperature"
      | "rejection",
    ref: string,
    name: string,
    branch: string,
    page: string,
    critical: boolean,
  ) {
    const key = kind + ":" + ref;
    conditions.add(key);
    const existing = d.alerts.find(
      (a) => a.condition === key && (!a.ended || !a.resolvedAt),
    );
    if (existing) {
      existing.ended = false;
      return existing;
    }
    const a: Alert = {
      id: uid("ALT"),
      inspection: "",
      kind,
      condition: key,
      ref,
      source: page,
      branch,
      caption: name,
      created: iso(),
      severity: critical ? "critical" : "warning",
    };
    timeline(a, "Alert created", name, "SAFORA");
    d.alerts.unshift(a);
    return a;
  }
  for (const p of o.products.filter((p) => !p.deleted && p.quantity > 0)) {
    const [state] = stockStates(p, o.warningDays);
    if (state === "Expired" || state === "Expiring soon")
      condition(
        state === "Expired" ? "expiredStock" : "expiringStock",
        p.id,
        p.name,
        p.branch,
        "inventory",
        state === "Expired",
      );
  }
  for (const p of o.products.filter(
    (p) => !p.deleted && p.quantity <= p.minimum,
  ))
    note(
      d,
      "low:" + p.id + ":" + p.moves.length,
      "Low stock",
      "inventory",
      p.id,
      p.branch,
      p.name,
    );
  for (const m of o.machines.filter((m) => !m.archived)) {
    if (m.nextMaintenance < today())
      condition("maintenance", m.id, m.name, m.branch, "equipment", false);
    const reading = m.readings[0];
    if (
      readingFailed(m) &&
      !(
        reading.inspection &&
        d.alerts.some(
          (a) =>
            a.inspection === reading.inspection &&
            a.kind === "temperature" &&
            a.equipment === m.id,
        )
      )
    ) {
      const alert = condition(
        "equipmentTemperature",
        m.id,
        m.name,
        m.branch,
        "equipment",
        true,
      );
      if (alert.measurement === undefined) {
        alert.measurement = reading.value;
        alert.limits = [m.min, m.max];
        alert.affected = o.products
          .filter((p) => !p.deleted && p.quantity > 0 && p.equipment === m.id)
          .map(({ id, name, batch }) => ({ id, name, batch }));
      }
    }
  }
  for (const r of o.deliveries)
    if (!r.accepted)
      condition("rejection", r.id, r.product, r.branch, "deliveries", false);
  for (const a of d.alerts) {
    if (a.condition && !conditions.has(a.condition)) a.ended = true;
    const info = alertInfo(d, a);
    if (!a.timeline)
      a.timeline = [
        {
          date: info.date,
          label: "Alert created",
          detail: a.caption || a.inspection,
          by: info.employee || "SAFORA",
        },
        ...(a.resolvedAt
          ? [
              {
                date: a.resolvedAt,
                label: "Alert resolved",
                detail: a.action || "",
                by: "Manager",
              },
            ]
          : []),
      ];
    note(
      d,
      "alert:" + a.id,
      a.source === "equipment"
        ? "Equipment alert"
        : a.source === "inventory"
          ? "Inventory alert"
          : a.source === "deliveries"
            ? "Rejected delivery"
            : "Failed inspection",
      "alerts",
      a.id,
      info.branch,
      a.caption || a.inspection,
      info.date,
    );
  }
  for (const e of o.events) {
    const current = today();
    const days = new Set([current, offsetDate(1)]);
    if (
      e.type !== "Scheduled inspection" &&
      e.assignee &&
      e.lastChecked &&
      e.lastChecked < current
    ) {
      const cursor = new Date(e.lastChecked + "T12:00");
      cursor.setDate(cursor.getDate() + 1);
      for (let day = dayKey(cursor); day < current; day = dayKey(cursor)) {
        if (occurs(e, day)) days.add(day);
        cursor.setDate(cursor.getDate() + 1);
      }
    }
    e.lastChecked = current;
    if (e.type !== "Scheduled inspection" && e.date > offsetDate(1))
      days.add(e.date);
    for (const day of days) {
      if (!occurs(e, day)) continue;
      if (e.type === "Scheduled inspection")
        note(
          d,
          "event:" + e.id + day,
          "Upcoming inspection",
          "calendar",
          e.id,
          e.branch,
          e.title,
        );
      if (e.type !== "Scheduled inspection" && e.assignee) {
        const id = "RUN-" + e.id + "-" + day;
        if (!o.tasks.some((t) => t.id === id))
          o.tasks.unshift({
            id,
            eventId: e.id,
            title: e.title,
            description: "",
            assignee: e.assignee,
            branch: e.branch,
            priority: "Normal",
            stage: "To do",
            created: iso(),
            due: day,
            inspection: "",
            alert: "",
            equipment: "",
            notes: "",
            photo: "",
          });
      }
    }
  }
  for (const task of o.tasks)
    note(
      d,
      "task:" + task.id + ":" + task.assignee,
      "Task assigned",
      "tasks",
      task.id,
      task.branch,
      task.title,
      task.created,
    );
  return d;
}
export function fileDownload(name: string, body: string, type: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
