import { useState } from "react";
import { createPortal } from "react-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  LineChart,
  Line,
} from "recharts";
import { Download, Printer, ShieldCheck } from "lucide-react";
import {
  branches,
  dayKey,
  passed,
  checks,
  compliance,
  tempOK,
  downloadCSV,
  type Inspection,
} from "@/lib/demo";
import {
  alertInfo,
  offsetDate,
  today,
  stockStates,
  overdue,
  cold,
} from "@/lib/operations";
import { useLanguage } from "../Language";
import { useOps } from "./context";
import { Empty } from "../UI";
import { Heading } from "./Controls";
import { TemperaturePlot } from "./Stock";
function categories(i: Inspection) {
  return i.snapshot
    ? i.snapshot.answers.map((q) => ({
        label: q.label,
        failed: q.failed,
        sample: q.sample,
      }))
    : [
        {
          label: "Refrigerator temperature",
          failed: !tempOK(i.temperature),
          sample: true,
        },
        ...checks.map(([label], n) => ({
          label,
          failed: !i.checks[n],
          sample: true,
        })),
      ];
}
type Filters = { branch: string; from: string; to: string };
function FilterBar({
  v,
  change,
  children,
}: {
  v: Filters;
  change: (v: Filters) => void;
  children?: React.ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <div className="ops-tools report-filters">
      <label>
        {t("Branch")}
        <select
          value={v.branch}
          onChange={(e) => change({ ...v, branch: e.target.value })}
        >
          <option value="">{t("All branches")}</option>
          {branches.map((b) => (
            <option key={b} value={b}>
              {t(b)}
            </option>
          ))}
        </select>
      </label>
      {(["from", "to"] as const).map((k) => (
        <label key={k}>
          {t(k === "from" ? "From date" : "Through date")}
          <input
            type="date"
            value={v[k]}
            min={k === "to" ? v.from : undefined}
            max={k === "from" ? v.to : undefined}
            onChange={(e) => change({ ...v, [k]: e.target.value })}
          />
        </label>
      ))}
      {children}
    </div>
  );
}
function inRange(v: Filters, b: string, date: string) {
  const key = date.length === 10 ? date : dayKey(new Date(date));
  return (
    (!v.branch || b === v.branch) &&
    (!v.from || key >= v.from) &&
    (!v.to || key <= v.to)
  );
}
type Point = { name: string; value: number };
function count(values: string[]): Point[] {
  const groups = new Map<string, number>();
  for (const v of values) groups.set(v, (groups.get(v) ?? 0) + 1);
  return Array.from(groups, ([name, value]) => ({ name, value }));
}
function Chart({
  title,
  points,
  line = false,
  unit = "Records",
}: {
  title: string;
  points: Point[];
  line?: boolean;
  unit?: string;
}) {
  const { t, num } = useLanguage(),
    Chart = line ? LineChart : BarChart;
  return (
    <section className="panel analytic-chart">
      <h2>{t(title)}</h2>
      {points.length ? (
        <div>
          <ResponsiveContainer width="100%" height="100%">
            <Chart
              data={points}
              margin={{ left: -18, right: 12, bottom: 9, top: 12 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 4" />
              <XAxis dataKey="name" tick={{ fontSize: 9 }} minTickGap={12} />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 10 }}
                tickFormatter={num}
              />
              <Tooltip />
              {line ? (
                <Line
                  dataKey="value"
                  name={t(unit)}
                  stroke="#148763"
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              ) : (
                <Bar
                  dataKey="value"
                  name={t(unit)}
                  fill="#319879"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                  isAnimationActive={false}
                />
              )}
            </Chart>
          </ResponsiveContainer>
        </div>
      ) : (
        <Empty>{t("No matching records.")}</Empty>
      )}
    </section>
  );
}
export function Analytics() {
  const { data } = useOps(),
    o = data.ops,
    { t, num, percent, alertTitle, dateText } = useLanguage(),
    [f, setF] = useState<Filters>({ branch: "", from: "", to: "" }),
    [category, cat] = useState(""),
    [emp, setEmp] = useState(""),
    [period, setPeriod] = useState("Weekly"),
    [equipment, equip] = useState("");
  const employee = o.staff.find((p) => p.id === emp);
  const allCats = new Map(
      data.inspections.flatMap((i) =>
        categories(i).map(
          (q) => [q.label, q.sample ? t(q.label) : q.label] as const,
        ),
      ),
    ),
    ins = data.inspections.filter(
      (i) =>
        inRange(f, i.branch, i.date) &&
        (!category || categories(i).some((q) => q.label === category)) &&
        (!emp ||
          i.employeeId === emp ||
          (!i.employeeId &&
            (i.employee === employee?.name ||
              employee?.previousNames?.includes(i.employee)))),
    );
  const ids = new Set(ins.map((i) => i.id)),
    issues = data.alerts.filter((a) => {
      const info = alertInfo(data, a);
      return (
        inRange(f, info.branch, info.date) &&
        (a.inspection ? ids.has(a.inspection) : !category && !emp)
      );
    }),
    resolved = issues.filter((a) => a.resolvedAt),
    intervals = resolved.map((a) =>
      Math.max(
        0,
        (Date.parse(a.resolvedAt!) - Date.parse(alertInfo(data, a).date)) /
          3600000,
      ),
    );
  const trend = count(
    ins.map((i) => {
      const d = new Date(i.date);
      if (period === "Monthly") d.setDate(1);
      else d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
      return dayKey(d);
    }),
  )
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((x) => ({ ...x, name: dateText(x.name + "T12:00") }));
  const activeMachines = o.machines.filter(
      (m) => (!f.branch || m.branch === f.branch) && cold(m),
    ),
    machine =
      activeMachines.find((m) => m.id === equipment) ?? activeMachines[0];
  const tasks = o.tasks.filter(
    (k) => inRange(f, k.branch, k.created) && (!emp || k.assignee === emp),
  );
  return (
    <>
      <Heading
        title="Analytics"
        desc="Explore inspection performance and operational trends from saved records."
      />
      <section className="panel">
        <FilterBar v={f} change={setF}>
          <label>
            {t("Inspection category")}
            <select value={category} onChange={(e) => cat(e.target.value)}>
              <option value="">{t("All categories")}</option>
              {Array.from(allCats, ([c, label]) => (
                <option value={c} key={c}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("Employee")}
            <select value={emp} onChange={(e) => setEmp(e.target.value)}>
              <option value="">{t("All employees")}</option>
              {o.staff.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </FilterBar>
      </section>
      <div className="ops-metrics analytic-metrics">
        {[
          ["Inspection pass rate", ins.length ? percent(compliance(ins)) : "—"],
          ["Inspections", num(ins.length)],
          [
            "Average resolution time",
            intervals.length
              ? num(
                  Math.round(
                    (intervals.reduce((a, b) => a + b, 0) / intervals.length) *
                      10,
                  ) / 10,
                ) +
                " " +
                t("hours")
              : "—",
          ],
          ["Open alerts", num(issues.length - resolved.length)],
        ].map(([label, val]) => (
          <div className="panel" key={label}>
            <small>{t(label)}</small>
            <b>{val}</b>
          </div>
        ))}
      </div>
      <div className="ops-tools">
        <div className="tabs">
          {["Weekly", "Monthly"].map((s) => (
            <button
              key={s}
              className={period === s ? "on" : ""}
              onClick={() => setPeriod(s)}
            >
              {t(s)}
            </button>
          ))}
        </div>
      </div>
      <div className="insights-grid">
        <Chart title="Inspection trends" points={trend} line />
        <Chart
          title="Branch performance"
          unit="Pass rate (%)"
          points={branches
            .filter((b) => ins.some((i) => i.branch === b))
            .map((b) => ({
              name: t(b),
              value: compliance(ins.filter((i) => i.branch === b)),
            }))}
        />
        <Chart
          title="Failed checks by category"
          points={count(
            ins.flatMap((i) =>
              categories(i)
                .filter((q) => q.failed && (!category || q.label === category))
                .map((q) => (q.sample ? t(q.label) : q.label)),
            ),
          )}
        />
        <Chart
          title="Most frequent problems"
          points={count(
            issues.map((a) =>
              a.kind === "checklist" && a.caption ? a.caption : alertTitle(a),
            ),
          )
            .sort((a, b) => b.value - a.value)
            .slice(0, 6)}
        />
        <Chart
          title="Alert status"
          points={count(
            issues.map((a) => t(a.resolvedAt ? "Resolved" : "Open")),
          )}
        />
        <Chart
          title="Task completion rates"
          unit="Completion (%)"
          points={o.staff
            .filter((p) => tasks.some((k) => k.assignee === p.id))
            .map((p) => {
              const list = tasks.filter((k) => k.assignee === p.id);
              return {
                name: p.name,
                value: Math.round(
                  (list.filter((k) => k.stage === "Completed").length /
                    list.length) *
                    100,
                ),
              };
            })}
        />
        <Chart
          title="Inventory expiration trends"
          points={count(
            o.products
              .filter((p) => !p.deleted && inRange(f, p.branch, p.expires))
              .map((p) => p.expires.slice(0, 7)),
          ).sort((a, b) => a.name.localeCompare(b.name))}
        />
        <section className="panel analytic-chart">
          <h2>{t("Equipment temperature trends")}</h2>
          <select
            aria-label={t("Equipment")}
            value={machine?.id ?? ""}
            onChange={(e) => equip(e.target.value)}
          >
            {activeMachines.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <TemperaturePlot
            readings={
              machine?.readings.filter((r) =>
                inRange(f, machine.branch, r.date),
              ) ?? []
            }
          />
        </section>
      </div>
    </>
  );
}
const kinds = [
  "Daily inspection report",
  "Weekly food safety report",
  "Monthly branch performance report",
  "Inventory expiration report",
  "Equipment temperature report",
  "Corrective action report",
  "Employee task report",
  "Supplier delivery report",
];
export function Reports() {
  const { data, notify } = useOps(),
    o = data.ops,
    { t, dateText, time, num, percent, alertTitle, actionText } = useLanguage(),
    [kind, setKind] = useState(kinds[0]),
    [f, setF] = useState<Filters>({ branch: "", from: today(), to: today() });
  const ins = data.inspections.filter((i) => inRange(f, i.branch, i.date)),
    issues = data.alerts.filter((a) => {
      const info = alertInfo(data, a);
      return inRange(f, info.branch, info.date);
    });
  let headers: string[] = [],
    rows: string[][] = [];
  const date = (s: string) => dateText(s.length === 10 ? s + "T12:00" : s);
  switch (kinds.indexOf(kind)) {
    case 0:
      headers = [
        "Inspection ID",
        "Branch",
        "Employee",
        "Date and time",
        "Result",
      ];
      rows = ins.map((i) => [
        i.id,
        t(i.branch),
        i.employee,
        date(i.date) + " " + time(i.date),
        t(passed(i) ? "Passed" : "Failed"),
      ]);
      break;
    case 1: {
      headers = [
        "Date",
        "Inspections",
        "Failed",
        "Critical alerts",
        "Resolved issues",
      ];
      const dates = new Set([
        ...ins.map((i) => dayKey(new Date(i.date))),
        ...issues.map((a) => dayKey(new Date(alertInfo(data, a).date))),
      ]);
      rows = [...dates].sort().map((key) => {
        const inspected = ins.filter((i) => dayKey(new Date(i.date)) === key),
          reported = issues.filter(
            (a) => dayKey(new Date(alertInfo(data, a).date)) === key,
          );
        return [
          date(key),
          num(inspected.length),
          num(inspected.filter((i) => !passed(i)).length),
          num(
            reported.filter((a) => a.severity.toLowerCase() === "critical")
              .length,
          ),
          num(reported.filter((a) => a.resolvedAt).length),
        ];
      });
      break;
    }
    case 2:
      headers = [
        "Branch",
        "Inspections",
        "Passed",
        "Failed",
        "Inspection pass rate",
        "Open alerts",
      ];
      rows = branches
        .filter((b) => !f.branch || f.branch === b)
        .map((b) => {
          const list = ins.filter((i) => i.branch === b),
            good = list.filter(passed).length;
          return [
            t(b),
            num(list.length),
            num(good),
            num(list.length - good),
            list.length ? percent(compliance(list)) : "—",
            num(
              issues.filter(
                (a) => !a.resolvedAt && alertInfo(data, a).branch === b,
              ).length,
            ),
          ];
        });
      break;
    case 3:
      headers = [
        "Product",
        "Branch",
        "Batch",
        "Expiration date",
        "Quantity",
        "Status",
      ];
      rows = o.products
        .filter((p) => !p.deleted && inRange(f, p.branch, p.expires))
        .map((p) => [
          p.name,
          t(p.branch),
          p.batch,
          date(p.expires),
          num(p.quantity) + " " + t(p.unit),
          stockStates(p, o.warningDays)
            .map((s) => t(s))
            .join(", "),
        ]);
      break;
    case 4:
      headers = [
        "Equipment",
        "Branch",
        "Date and time",
        "Temperature (°C)",
        "Employee",
      ];
      rows = o.machines.flatMap((m) =>
        m.readings
          .filter((r) => inRange(f, m.branch, r.date))
          .map((r) => [
            m.name,
            t(m.branch),
            date(r.date) + " " + time(r.date),
            num(r.value),
            r.by,
          ]),
      );
      break;
    case 5:
      headers = [
        "Related alert",
        "Branch",
        "Status",
        "Task",
        "Corrective action",
        "Follow-up temperature",
      ];
      rows = issues.map((a) => {
        const jobs = o.tasks.filter((k) => k.alert === a.id);
        return [
          alertTitle(a) + " · " + a.id,
          t(alertInfo(data, a).branch),
          t(a.resolvedAt ? "Resolved" : "Open"),
          jobs.map((k) => k.title).join(", "),
          actionText(a) || "—",
          jobs
            .filter((k) => k.followup !== undefined)
            .map((k) => num(k.followup!) + " °C")
            .join(", "),
        ];
      });
      break;
    case 6:
      headers = [
        "Task",
        "Branch",
        "Assigned employee",
        "Due date",
        "Status",
        "Completion notes",
      ];
      rows = o.tasks
        .filter((k) => inRange(f, k.branch, k.due))
        .map((k) => [
          k.title,
          t(k.branch),
          o.staff.find((p) => p.id === k.assignee)?.name || "",
          date(k.due),
          t(k.stage) + (overdue(k) ? " · " + t("Overdue") : ""),
          k.notes,
        ]);
      break;
    case 7:
      headers = [
        "Supplier",
        "Product",
        "Branch",
        "Batch",
        "Delivery date",
        "Quantity",
        "Result",
        "Rejection reason",
      ];
      rows = o.deliveries
        .filter((r) => inRange(f, r.branch, r.date))
        .map((r) => [
          o.suppliers.find((s) => s.id === r.supplier)?.name || "",
          r.product,
          t(r.branch),
          r.batch,
          date(r.date),
          num(r.quantity) + " " + t(r.unit),
          t(r.accepted ? "Accepted" : "Rejected"),
          r.reason,
        ]);
      break;
  }
  const table = (
    <table>
      <thead>
        <tr>
          {headers.map((h) => (
            <th key={h}>{t(h)}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, k) => (
          <tr key={k}>
            {r.map((v, n) => (
              <td key={n}>{v || "—"}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <>
      <Heading
        title="Reports"
        desc="Generate branch reports from recorded inspections and operations."
      />
      <section className="panel">
        <div className="ops-tools">
          <label>
            {t("Report type")}
            <select
              value={kind}
              onChange={(e) => {
                const s = e.target.value;
                setKind(s);
                setF({
                  ...f,
                  from:
                    s === kinds[0]
                      ? today()
                      : s === kinds[1]
                        ? offsetDate(-6)
                        : s === kinds[2]
                          ? today().slice(0, 7) + "-01"
                          : "",
                  to: kinds.indexOf(s) < 3 ? today() : "",
                });
              }}
            >
              {kinds.map((s) => (
                <option key={s} value={s}>
                  {t(s)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <FilterBar v={f} change={setF} />
      </section>
      <section className="panel report-preview">
        <div className="panel-head">
          <h2>{t(kind)}</h2>
          <div className="ops-actions">
            <button
              className="secondary compact"
              onClick={() => {
                downloadCSV(
                  [headers.map((h) => t(h)), ...rows],
                  "safora-report",
                );
                notify("Report exported.");
              }}
            >
              <Download size={14} />
              {t("Export CSV")}
            </button>
            <button className="primary compact" onClick={() => window.print()}>
              <Printer size={14} />
              {t("Print / Save as PDF")}
            </button>
          </div>
        </div>
        <div className="table-scroll">{table}</div>
        {!rows.length && <Empty>{t("No matching records.")}</Empty>}
      </section>
      {createPortal(
        <article className="print-report">
          <header>
            <span className="report-brand">
              <ShieldCheck />
              SAFORA
            </span>
            <h1>{t(kind)}</h1>
            <p>
              {t(f.branch || "All branches")} · {f.from ? date(f.from) : "…"} –{" "}
              {f.to ? date(f.to) : "…"}
            </p>
          </header>
          {table}
          {!rows.length && <p>{t("No matching records.")}</p>}
          <footer>
            {t("Report generated")} · {date(today())}
            <p>
              {t(
                "Prototype-generated report. For university demonstration only.",
              )}{" "}
              {t("This report is not an official regulatory certificate.")}
            </p>
          </footer>
        </article>,
        document.body,
      )}
    </>
  );
}
