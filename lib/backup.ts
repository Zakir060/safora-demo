import {
  branches,
  alertTypes,
  migrate,
  seed,
  storageKey,
  type Data,
} from "./demo";
import {
  qTypes,
  taskStages,
  scheduledTypes,
  machineTypes,
  reconcile,
} from "./operations";
type Rule = (v: unknown) => boolean;
const str: Rule = (v) => typeof v === "string",
  nonempty: Rule = (v) => typeof v === "string" && !!v.trim(),
  num: Rule = (v) => typeof v === "number" && Number.isFinite(v),
  bool: Rule = (v) => typeof v === "boolean",
  date: Rule = (v) =>
    typeof v === "string" &&
    /^\d{4}-\d\d-\d\d$/.test(v) &&
    !isNaN(Date.parse(v)),
  stamp: Rule = (v) => typeof v === "string" && !isNaN(Date.parse(v)),
  photo: Rule = (v) =>
    typeof v === "string" &&
    (!v ||
      (/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(v) &&
        v.length <= 800000));
const opt =
  (rule: Rule): Rule =>
  (v) =>
    v === undefined || rule(v);
const one =
  (...values: readonly string[]): Rule =>
  (v) =>
    typeof v === "string" && values.includes(v);
const list =
  (rule: Rule): Rule =>
  (v) =>
    Array.isArray(v) && v.every(rule);
const obj =
  (fields: Record<string, Rule>): Rule =>
  (v) =>
    !!v &&
    typeof v === "object" &&
    !Array.isArray(v) &&
    Object.entries(fields).every(([k, test]) =>
      test((v as Record<string, unknown>)[k]),
    );
const branch = one(...branches),
  entity = (fields: Record<string, Rule>) => obj({ id: nonempty, ...fields });
const question = {
  id: nonempty,
  label: nonempty,
  type: one(...qTypes),
  required: bool,
  choices: list(str),
  fail: str,
  equipmentRange: opt(bool),
  min: opt(num),
  max: opt(num),
  sample: opt(bool),
};
const inspection = entity({
  branch,
  employee: nonempty,
  date: stamp,
  temperature: (v) => v === null || num(v),
  checks: list(bool),
  notes: str,
  photo: opt(photo),
  employeeId: opt(str),
  equipment: opt(str),
  snapshot: opt(
    obj({
      id: nonempty,
      name: nonempty,
      sample: opt(bool),
      answers: list(obj({ ...question, value: str, failed: bool })),
    }),
  ),
});
const alert = entity({
  inspection: str,
  kind: opt(one(...Object.keys(alertTypes))),
  severity: one("Critical", "Warning", "Low", "critical", "warning", "low"),
  resolvedAt: opt(stamp),
  measurement: opt(num),
  action: opt(str),
  caption: opt(str),
  branch: opt(branch),
  created: opt(stamp),
  ref: opt(str),
  source: opt(one("inventory", "equipment", "deliveries")),
  limits: opt((v) => Array.isArray(v) && v.length === 2 && v.every(num)),
  affected: opt(list(entity({ name: str, batch: str }))),
  timeline: opt(list(obj({ date: stamp, label: str, by: str, detail: str }))),
});
const entry = obj({
  key: nonempty,
  page: nonempty,
  id: nonempty,
  label: str,
  date: stamp,
  branch: str,
  detail: str,
});
const ops = obj({
  staff: list(
    entity({
      name: nonempty,
      branch,
      role: str,
      active: bool,
      previousNames: opt(list(str)),
    }),
  ),
  suppliers: list(
    entity({ name: nonempty, contact: str, categories: str, notes: str }),
  ),
  products: list(
    entity({
      name: nonempty,
      category: str,
      quantity: (v) => num(v) && Number(v) >= 0,
      unit: str,
      batch: nonempty,
      supplier: nonempty,
      branch,
      location: str,
      equipment: str,
      received: date,
      expires: date,
      minimum: (v) => num(v) && Number(v) >= 0,
      notes: str,
      moves: list(obj({ date: stamp, delta: num, reason: str })),
      deleted: opt(bool),
    }),
  ),
  machines: list(
    entity({
      name: nonempty,
      type: one(...machineTypes),
      branch,
      status: str,
      min: num,
      max: num,
      lastInspection: (v) => v === "" || date(v),
      lastMaintenance: date,
      nextMaintenance: date,
      notes: str,
      archived: bool,
      readings: list(
        obj({
          date: stamp,
          value: num,
          by: str,
          inspection: opt(str),
          task: opt(str),
        }),
      ),
      maintenance: list(obj({ date, notes: str })),
    }),
  ),
  deliveries: list(
    entity({
      supplier: nonempty,
      branch,
      product: nonempty,
      batch: nonempty,
      quantity: (v) => num(v) && Number(v) > 0,
      unit: str,
      date,
      expires: date,
      temperature: opt(num),
      packaging: str,
      accepted: bool,
      reason: str,
      photo,
      inventory: str,
    }),
  ),
  tasks: list(
    entity({
      title: nonempty,
      description: str,
      assignee: nonempty,
      branch,
      priority: one("Low", "Normal", "High"),
      stage: one(...taskStages),
      created: stamp,
      due: date,
      inspection: str,
      alert: str,
      equipment: str,
      notes: str,
      photo,
      followup: opt(num),
      reviewedAt: opt(stamp),
      eventId: opt(str),
      previousWork: opt(
        list(
          obj({
            date: stamp,
            stage: str,
            notes: str,
            photo,
            followup: opt(num),
          }),
        ),
      ),
    }),
  ),
  templates: list(
    entity({
      name: nonempty,
      branches: list(branch),
      questions: list(obj(question)),
      archived: bool,
      sample: opt(bool),
    }),
  ),
  events: list(
    entity({
      title: nonempty,
      type: one(...scheduledTypes),
      lastChecked: opt(date),
      branch,
      date,
      repeat: one("Once", "Daily", "Weekly", "Monthly"),
      assignee: str,
    }),
  ),
  notifications: list(entry),
  activity: list(entry),
  read: list(str),
  warningDays: (v) => Number.isInteger(v) && Number(v) >= 0 && Number(v) <= 30,
});
export function validateBackup(value: unknown): Data {
  const bad = () => {
    throw Error("Invalid or unsupported workspace backup.");
  };
  if (!obj({ inspections: list(inspection), alerts: list(alert) })(value))
    bad();
  const raw = value as Data;
  if (Number(raw.version) !== 1 && (raw.version !== 2 || !ops(raw.ops))) bad();
  const d = migrate(raw),
    o = d.ops;
  for (const rows of [
    d.inspections,
    d.alerts,
    o.staff,
    o.products,
    o.machines,
    o.tasks,
    o.suppliers,
    o.deliveries,
    o.templates,
    o.events,
  ])
    if (new Set(rows.map((x) => x.id)).size !== rows.length) bad();
  const has = (list: { id: string }[], id?: string) =>
    !id || list.some((x) => x.id === id);
  for (const a of d.alerts) {
    if (
      !has(d.inspections, a.inspection) ||
      (!a.inspection && (!a.source || !a.created || !a.branch || !a.ref)) ||
      !has(o.machines, a.equipment) ||
      (a.source === "inventory" && !has(o.products, a.ref)) ||
      (a.source === "equipment" && !has(o.machines, a.ref)) ||
      (a.source === "deliveries" && !has(o.deliveries, a.ref))
    )
      bad();
  }
  for (const p of o.products)
    if (!has(o.machines, p.equipment) || !has(o.suppliers, p.supplier)) bad();
  for (const r of o.deliveries)
    if (
      !has(o.suppliers, r.supplier) ||
      !has(o.products, r.inventory) ||
      (!r.accepted && r.inventory)
    )
      bad();
  for (const k of o.tasks)
    if (
      !has(o.staff, k.assignee) ||
      !has(o.machines, k.equipment) ||
      !has(d.alerts, k.alert) ||
      !has(d.inspections, k.inspection)
    )
      bad();
  for (const e of o.events) if (!has(o.staff, e.assignee)) bad();
  for (const template of o.templates) {
    if (
      new Set(template.questions.map((q) => q.id)).size !==
      template.questions.length
    )
      bad();
  }
  for (const i of d.inspections) {
    if (!has(o.staff, i.employeeId) || !has(o.machines, i.equipment)) bad();
    for (const q of i.snapshot?.answers ?? [])
      if (q.type === "Photo evidence" && !photo(q.value)) bad();
  }
  return d;
}

export function readData(): Data {
  const raw = localStorage.getItem(storageKey);
  if (!raw) {
    const data = seed();
    localStorage.setItem(storageKey, JSON.stringify(data));
    return data;
  }
  const parsed = JSON.parse(raw),
    d = validateBackup(parsed);
  const next = reconcile(d),
    serialized = JSON.stringify(next);
  try {
    if (parsed.version === 1 && !localStorage.getItem("safora-before-v2"))
      localStorage.setItem("safora-before-v2", raw);
    if (serialized !== raw) localStorage.setItem(storageKey, serialized);
  } catch (e) {
    // A full browser store still permits inspecting and exporting the workspace.
    // Explicit writes report the storage error without discarding the saved data.
    if (!(e instanceof DOMException) || e.name !== "QuotaExceededError")
      throw e;
  }
  return next;
}
