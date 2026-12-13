import { useState } from "react";
import { ClipboardCheck, Thermometer, Camera, Building2 } from "lucide-react";
import { useOps } from "./ops/context";
import { useLanguage } from "./Language";
import { branches, type Inspection, type Alert } from "@/lib/demo";
import {
  uid,
  iso,
  today,
  timeline,
  logActivity,
  answerFailed,
  cold,
  type Answer,
  type Machine,
} from "@/lib/operations";
import { Empty } from "./UI";
import { PhotoField } from "./ops/Controls";
export function snapshotAlerts(i: Inspection, m?: Machine): Alert[] {
  const failed = i.snapshot!.answers.filter((q) => q.failed);
  return failed.map((q) => {
    const kind =
      q.type === "Temperature input"
        ? "temperature"
        : (
              ["cleanliness", "expiration", "delivery", "hygiene"] as string[]
            ).includes(q.id)
          ? (q.id as "cleanliness" | "expiration" | "delivery" | "hygiene")
          : "checklist";
    const a: Alert = {
      id: uid("ALT"),
      inspection: i.id,
      kind,
      severity:
        kind === "temperature" || kind === "expiration"
          ? "critical"
          : kind === "cleanliness"
            ? "low"
            : "warning",
      caption: q.sample ? undefined : q.label,
      equipment: m?.id,
      measurement:
        q.type === "Temperature input"
          ? Number(q.value.replace(",", "."))
          : undefined,
      limits:
        q.type === "Temperature input" &&
        q.min !== undefined &&
        q.max !== undefined
          ? [q.min, q.max]
          : undefined,
    };
    timeline(a, "Inspection submitted", i.id, i.employee);
    return a;
  });
}
export default function InspectionForm({
  equipmentId,
}: {
  equipmentId: string;
}) {
  const { data, save, person, role, branch, setBranch, go } = useOps(),
    { t, num } = useLanguage(),
    o = data.ops;
  const available = o.templates.filter(
    (x) => !x.archived && x.branches.includes(branch),
  );
  const selectedMachine = o.machines.find((m) => m.id === equipmentId);
  const [tpl, setTpl] = useState(
      equipmentId
        ? selectedMachine && cold(selectedMachine)
          ? "TPL-102"
          : "TPL-105"
        : "TPL-101",
    ),
    [unit, setUnit] = useState(equipmentId),
    [values, setValues] = useState<Record<string, string>>({}),
    [notes, setNotes] = useState(""),
    [photo, setPhoto] = useState(""),
    [error, setError] = useState(""),
    [uploads, setUploads] = useState(0),
    [busy, setBusy] = useState(false),
    [completed, done] = useState("");
  const template = available.find((x) => x.id === tpl) ?? available[0];
  const needsTemp = template?.questions.some(
      (q) => q.type === "Temperature input",
    ),
    machines = o.machines.filter(
      (m) => !m.archived && m.branch === branch && (!needsTemp || cold(m)),
    ),
    m =
      machines.find((m) => m.id === unit) ??
      (needsTemp ? machines[0] : undefined);
  const questions =
    template?.questions.map((q) =>
      q.type === "Temperature input" && m
        ? {
            ...q,
            min: Math.max(q.min ?? -Infinity, m.min),
            max: Math.min(q.max ?? Infinity, m.max),
          }
        : q,
    ) ?? [];
  // The sample refrigerator check follows the equipment's configured demonstration range.
  for (const q of questions)
    if (
      q.type === "Temperature input" &&
      q.sample &&
      q.equipmentRange !== false &&
      m
    ) {
      q.min = m.min;
      q.max = m.max;
    }
  const set = (q: string, v: string) =>
    setValues((prev) => ({ ...prev, [q]: v }));
  if (completed)
    return (
      <section className="panel success-card">
        <ClipboardCheck size={34} />
        <h1>{t("Inspection submitted")}</h1>
        <p>
          {completed} · {t(branch)}
        </p>
        <button
          className="primary"
          onClick={() => go(role === "Manager" ? "dashboard" : "employee")}
        >
          {t("Back to workspace")}
        </button>
      </section>
    );
  return (
    <>
      <div className="page-heading">
        <h1>{t("Daily inspection")}</h1>
        <p>{t("Record the daily food safety checks for your branch.")}</p>
      </div>
      <form
        className="form-layout"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          if (!template || busy || uploads > 0) return;
          if (!person) {
            setError("Select an active employee.");
            return;
          }
          const answers: Answer[] = questions.map((q) => {
            const value = (values[q.id] ?? "").trim();
            return {
              ...structuredClone(q),
              value,
              failed: answerFailed(q, value),
            };
          });
          if (
            answers.some(
              (q) =>
                (q.required && !q.value) ||
                (q.value &&
                  ["Numeric input", "Temperature input"].includes(q.type) &&
                  (!/^[-+]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(q.value) ||
                    !Number.isFinite(Number(q.value.replace(",", "."))))),
            )
          ) {
            setError("Complete all required checks with valid values.");
            return;
          }
          setBusy(true);
          let id = "";
          try {
            const ok = await save((d) => {
              if (!d.ops.staff.some((e) => e.active && e.id === person.id))
                throw Error("Select an active employee.");
              id =
                "INS-" +
                (1 +
                  d.inspections.reduce(
                    (n, i) => Math.max(n, Number(i.id.slice(4)) || 0),
                    1000,
                  ));
              const q = answers.find(
                (q) => q.type === "Temperature input" && q.value,
              );
              const measured = q ? Number(q.value.replace(",", ".")) : null;
              const i: Inspection = {
                id,
                branch,
                employee: person.name,
                employeeId: person.id,
                date: iso(),
                temperature: measured,
                checks: [],
                notes,
                photo: photo || undefined,
                equipment: m?.id,
                snapshot: {
                  id: template.id,
                  name: template.name,
                  sample: template.sample,
                  answers,
                },
              };
              const machine = d.ops.machines.find((x) => x.id === m?.id);
              if (machine) {
                if (machine.archived || machine.branch !== branch)
                  throw Error("Choose an available option");
                machine.lastInspection = today();
                if (measured !== null)
                  machine.readings.unshift({
                    date: i.date,
                    value: measured,
                    by: person.name,
                    inspection: id,
                  });
              }
              const alerts = snapshotAlerts(i, machine);
              for (const a of alerts)
                if (machine && a.kind === "temperature")
                  a.affected = d.ops.products
                    .filter(
                      (p) =>
                        !p.deleted &&
                        p.quantity > 0 &&
                        p.equipment === machine.id,
                    )
                    .map(({ id, name, batch }) => ({ id, name, batch }));
              d.inspections.unshift(i);
              d.alerts.unshift(...alerts);
              logActivity(
                d,
                "Inspection submitted",
                "history",
                id,
                branch,
                person.name,
              );
            }, "Inspection submitted successfully.");
            if (ok) done(id);
          } finally {
            setBusy(false);
          }
        }}
      >
        <section className="panel form-panel">
          <h2>
            <Building2 size={18} />
            {t("Inspection details")}
          </h2>
          <div className="ops-fields">
            <label>
              {t("Branch")}
              <select
                aria-label={t("Branch")}
                value={branch}
                onChange={(e) => {
                  setBranch(e.target.value);
                  setUnit("");
                  setValues({});
                }}
              >
                {branches.map((b) => (
                  <option key={b} value={b}>
                    {t(b)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Employee name")}
              <input readOnly value={person?.name ?? ""} />
            </label>
            <label>
              {t("Template")}
              <select
                aria-label={t("Template")}
                value={template?.id ?? ""}
                onChange={(e) => {
                  setTpl(e.target.value);
                  setValues({});
                  setError("");
                }}
              >
                {available.map((x) => (
                  <option value={x.id} key={x.id}>
                    {x.sample ? t(x.name) : x.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Related equipment")}
              <select
                aria-label={t("Related equipment")}
                value={m?.id ?? ""}
                onChange={(e) => setUnit(e.target.value)}
              >
                {(!needsTemp || !machines.length) && (
                  <option value="">{t("None")}</option>
                )}
                {machines.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>
        {template ? (
          <section className="panel form-panel">
            <h2>
              <ClipboardCheck size={18} />
              {t("Safety checklist")}
            </h2>
            {questions.map((q) => {
              const value = values[q.id] || "",
                label = q.sample ? t(q.label) : q.label;
              const choices =
                q.type === "Yes / No"
                  ? ["Yes", "No"]
                  : q.type === "Pass / Fail"
                    ? ["Passed", "Failed"]
                    : q.choices;
              return (
                <div key={q.id} className="dynamic-check">
                  <div className="check-row">
                    <div>
                      <strong>
                        {q.type === "Temperature input" && (
                          <Thermometer size={15} />
                        )}{" "}
                        {label}
                      </strong>
                      {(q.min !== undefined || q.max !== undefined) && (
                        <small>
                          {t("Configured range")} ·{" "}
                          {q.min === undefined ? "—" : num(q.min)} –{" "}
                          {q.max === undefined ? "—" : num(q.max)}{" "}
                          {q.type === "Temperature input" ? "°C" : ""}
                        </small>
                      )}
                      {!q.required && <small>{t("Optional")}</small>}
                    </div>
                    {q.type === "Photo evidence" ? (
                      <PhotoField
                        onBusy={(busy) =>
                          setUploads((n) => n + (busy ? 1 : -1))
                        }
                        label={label}
                        value={value}
                        change={(s) => set(q.id, s)}
                      />
                    ) : choices.length ? (
                      <div className="choices">
                        {choices.map((c) => (
                          <label
                            key={c}
                            className={
                              value === c
                                ? answerFailed(q, c)
                                  ? "selected-bad"
                                  : "selected-good"
                                : ""
                            }
                          >
                            <input
                              type="radio"
                              name={q.id}
                              checked={value === c}
                              onChange={() => set(q.id, c)}
                            />
                            {q.sample || q.type !== "Multiple choice"
                              ? t(c)
                              : c}
                          </label>
                        ))}
                      </div>
                    ) : (
                      <input
                        aria-label={label}
                        inputMode={q.type === "Text input" ? "text" : "decimal"}
                        value={value}
                        onChange={(e) => set(q.id, e.target.value)}
                        maxLength={500}
                      />
                    )}
                  </div>
                  {value && answerFailed(q, value) && (
                    <p className="inline-warning">
                      {t("This answer will generate an alert.")}
                    </p>
                  )}
                </div>
              );
            })}
          </section>
        ) : (
          <Empty>{t("No active templates for this branch.")}</Empty>
        )}
        <section className="panel form-panel">
          <h2>
            <Camera size={18} />
            {t("Notes and photo")}
          </h2>
          <label>
            {t("Inspection notes")}
            <textarea
              value={notes}
              maxLength={2000}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <PhotoField
            onBusy={(busy) => setUploads((n) => n + (busy ? 1 : -1))}
            label="Upload inspection photo"
            value={photo}
            change={setPhoto}
          />
        </section>
        {error && (
          <p className="inline-warning" role="alert">
            {t(error)}
          </p>
        )}
        <div className="form-actions">
          <button
            disabled={busy || uploads > 0 || !template}
            className="primary"
          >
            {t("Submit inspection")}
          </button>
        </div>
      </form>
    </>
  );
}
