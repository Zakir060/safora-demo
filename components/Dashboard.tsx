import { useOps } from "./ops/context";
import { OperationsSummary } from "./ops/Navigation";
import { alertInfo } from "@/lib/operations";
import { useLanguage } from "./Language";
import { useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  ClipboardCheck,
  TriangleAlert,
  ShieldCheck,
  CalendarDays,
  ChevronDown,
  Plus,
  Activity,
  CircleCheck,
  Thermometer,
  Truck,
  BrushCleaning,
  Clock3,
  MapPin,
} from "lucide-react";
import {
  severityLabel,
  alertKind,
  Data,
  Inspection,
  Alert,
  branches,
  shortBranch,
  passed,
  dayAgo,
  dayKey,
  compliance,
} from "@/lib/demo";
import { MiniTable, Empty, Pill } from "./UI";

function ShieldArt() {
  return (
    <svg
      className="shield-art"
      viewBox="0 0 510 170"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMaxYMid slice"
    >
      <defs>
        <pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M22 0H0V22" stroke="#92ebc2" strokeWidth=".6" opacity=".2" />
        </pattern>
        <linearGradient id="plate" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#5ee3a6" stopOpacity=".34" />
          <stop offset="1" stopColor="#21af84" stopOpacity=".09" />
        </linearGradient>
      </defs>
      <rect width="510" height="170" fill="url(#grid)" />
      <g stroke="#73ddb4" opacity=".26" transform="rotate(-23 360 90)">
        {Array.from({ length: 14 }, (_, n) => (
          <ellipse
            key={n}
            cx="352"
            cy="85"
            rx={64 + n * 13}
            ry={40 + n * 8}
            strokeWidth=".8"
          />
        ))}
      </g>
      <g stroke="#84e6bc" strokeWidth="1" opacity=".8">
        <path d="M273 48v-8h8m105 0h8v8m0 79v8h-8m-105 0h-8v-8" />
        <path d="M236 81h7m-3.5-3.5v7m201-52h7m-3.5-3.5v7m-35 90h7m-3.5-3.5v7" />
      </g>
      <path
        d="M334 33c13 9 25 13 43 17v31c0 25-20 43-43 54-24-11-43-29-43-54V50c18-4 30-8 43-17Z"
        fill="#164f49"
        stroke="#7ce8b7"
        strokeWidth="1.4"
      />
      <path
        d="M334 41c10 7 23 12 36 15v26c0 20-16 36-36 46-20-10-36-26-36-46V56c13-3 26-8 36-15Z"
        fill="url(#plate)"
        stroke="#71d9ac"
        strokeWidth=".8"
      />
      <path
        d="m316 84 12 12 25-27"
        stroke="#a4f5c8"
        strokeWidth="6.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
const chartColors = ["#119a73", "#ed997a"];
function TinyBars({ values, color }: { values: number[]; color: string }) {
  return (
    <div className="tiny-bars" aria-hidden="true">
      {values.map((v, n) => (
        <i
          key={n}
          style={{
            height: 4 + (v / Math.max(...values, 1)) * 23 + "px",
            background: color,
            opacity: 0.22 + (n / values.length) * 0.68,
          }}
        />
      ))}
    </div>
  );
}
export function AlertIcon({ a }: { a: Alert }) {
  const Icon =
    alertKind(a) === "temperature"
      ? Thermometer
      : alertKind(a) === "delivery"
        ? Truck
        : alertKind(a) === "cleanliness"
          ? BrushCleaning
          : TriangleAlert;
  return (
    <span className={"alert-icon " + a.severity.toLowerCase()}>
      <Icon size={17} />
    </span>
  );
}
export default function Dashboard({
  data,
  go,
  open,
  alertOpen,
  newInspection,
  branchOpen,
}: {
  data: Data;
  go: (p: string) => void;
  open: (i: Inspection) => void;
  alertOpen: (a: Alert) => void;
  newInspection: () => void;
  branchOpen: (s: string) => void;
}) {
  const { t, dateLabel, time, percent, num, alertTitle } = useLanguage();

  const ops = useOps();
  const [days, setDays] = useState(7);
  const records = data.inspections,
    active = data.alerts.filter((a) => !a.resolvedAt);
  const activity = Array.from({ length: days }, (_, n) => {
    const d = dayAgo(days - 1 - n),
      key = dayKey(d),
      items = records.filter((i) => dayKey(new Date(i.date)) === key);
    return {
      label: dateLabel(d, days === 7 ? "weekday" : "monthDay"),
      day: key,
      Passed: items.filter(passed).length,
      Failed: items.filter((i) => !passed(i)).length,
      total: items.length,
    };
  });
  const scores = [
    { name: "Passed", value: records.filter(passed).length },
    { name: "Failed", value: records.filter((i) => !passed(i)).length },
  ];
  const metrics = [
    {
      label: "Total branches",
      value: branches.length,
      icon: Building2,
      color: "blue",
      note: "Across Baku",
      values: activity.map(
        (x) =>
          new Set(
            records
              .filter((i) => dayKey(new Date(i.date)) === x.day)
              .map((i) => i.branch),
          ).size,
      ),
      bar: "#668fb9",
    },
    {
      label: "Today’s inspections",
      value: activity.at(-1)?.total || 0,
      icon: ClipboardCheck,
      color: "mint",
      note: "Submitted today",
      values: activity.map((x) => x.total),
      bar: "#159c77",
    },
    {
      label: "Active alerts",
      value: active.length,
      icon: TriangleAlert,
      color: "peach",
      note: "Awaiting resolution",
      values: activity.map(
        (x) =>
          data.alerts.filter((a) => {
            const stamp = alertInfo(data, a).date;
            return (
              stamp &&
              dayKey(new Date(stamp)) <= x.day &&
              (!a.resolvedAt || dayKey(new Date(a.resolvedAt)) > x.day)
            );
          }).length,
      ),
      bar: "#e39665",
    },
    {
      label: "Compliance rate",
      value: percent(compliance(records)),
      icon: ShieldCheck,
      color: "lilac",
      note: "Inspections passed",
      values: activity.map((x) => (x.total ? (x.Passed / x.total) * 100 : 0)),
      bar: "#9a8ec2",
    },
  ];
  return (
    <div className="dashboard">
      <section className="hero">
        <ShieldArt />
        <div className="hero-copy">
          <div className="hero-label">
            <span /> {t("OPERATIONS CENTER")}{" "}
          </div>
          <h1>{t("Food safety overview")}</h1>
          <div className="hero-date">
            <CalendarDays size={14} />
            {dateLabel(new Date(), "long")}
          </div>
        </div>
      </section>
      <div className="section-line">
        <h2>{t("Workspace snapshot")}</h2>
        <button className="primary compact" onClick={newInspection}>
          <Plus size={15} /> {t("New inspection")}{" "}
        </button>
      </div>
      <div className="metric-grid">
        {metrics.map((m) => (
          <button
            className="metric metric-button"
            key={m.label}
            onClick={() =>
              m.label === "Total branches"
                ? ops.go("branches")
                : m.label === "Active alerts"
                  ? ops.go("alerts")
                  : ops.go(
                      "history",
                      undefined,
                      m.label === "Compliance rate" ? "Passed" : "Today",
                    )
            }
          >
            <div className="metric-label">
              <span className={"icon-tile " + m.color}>
                <m.icon size={18} />
              </span>
              {t(m.label)}
            </div>
            <div className="metric-main">
              <b>{typeof m.value === "number" ? num(m.value) : m.value}</b>
              <TinyBars values={m.values.slice(-9)} color={m.bar} />
            </div>
            <small>{t(m.note)}</small>
          </button>
        ))}
      </div>
      <OperationsSummary stats />
      <div className="dashboard-grid">
        <section className="panel activity">
          <div className="panel-head">
            <div>
              <h2>{t("Inspection activity")}</h2>
              <p>{t("Daily inspection results")}</p>
            </div>
            <label className="period">
              <CalendarDays size={13} />
              <select
                aria-label={t("Activity period")}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
              >
                <option value={7}>{t("Last 7 days")}</option>
                <option value={14}>{t("Last 14 days")}</option>
              </select>
              <ChevronDown size={12} />
            </label>
          </div>
          <div className="legend">
            <span>
              <i />
              {t("Passed")}{" "}
            </span>
            <span>
              <i />
              {t("Failed")}{" "}
            </span>
          </div>
          <div className="line-chart">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart
                data={activity}
                margin={{ left: -28, right: 12, top: 9, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#35b78d" stopOpacity=".25" />
                    <stop offset="100%" stopColor="#35b78d" stopOpacity=".01" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  vertical={false}
                  stroke="#e4e9ed"
                  strokeDasharray="3 4"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "#72818e" }}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={9}
                  minTickGap={18}
                />
                <YAxis
                  tickFormatter={num}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: "#72818e" }}
                  tickCount={5}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 9,
                    fontSize: 12,
                    borderColor: "#e0e7e6",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="Passed"
                  name={t("Passed")}
                  stroke="#0c9c74"
                  strokeWidth={2.6}
                  fill="url(#area)"
                  dot={{ r: 3, fill: "white", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="Failed"
                  name={t("Failed")}
                  stroke="#e59877"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  fill="transparent"
                  dot={{ r: 2.3, fill: "white" }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="panel outcomes">
          <div className="panel-head">
            <div>
              <h2>{t("Inspection outcomes")}</h2>
              <p>{t("All-time result distribution")}</p>
            </div>
            <span className="subtle-icon">
              <Activity size={17} />
            </span>
          </div>
          <div className="donut">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={scores}
                  dataKey="value"
                  innerRadius="74%"
                  outerRadius="95%"
                  startAngle={90}
                  endAngle={-270}
                  paddingAngle={2}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {scores.map((s, k) => (
                    <Cell key={t(s.name)} fill={chartColors[k]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-label">
              <b>{num(records.length)}</b>
              <small>{t("Inspections")}</small>
            </div>
          </div>
          <div className="outcome-key">
            {scores.map((s, k) => (
              <div key={t(s.name)}>
                <span>
                  <i style={{ background: chartColors[k] }} />
                  {t(s.name)}
                </span>
                <b>{num(s.value)}</b>
                <small>
                  {percent(
                    records.length ? (s.value / records.length) * 100 : 0,
                  )}
                </small>
              </div>
            ))}
          </div>
        </section>
        <section className="panel recent">
          <div className="panel-head">
            <div>
              <h2>{t("Recent inspections")}</h2>
              <p>{t("Latest submissions across branches")}</p>
            </div>
            <button className="linkbtn" onClick={() => go("history")}>
              {t("View all")} <ArrowRight size={13} />
            </button>
          </div>
          <MiniTable items={records.slice(0, 4)} open={open} />
        </section>
        <section className="panel active-panel">
          <div className="panel-head">
            <div>
              <h2>
                {t("Active alerts")}{" "}
                <span className="count">{active.length}</span>
              </h2>
              <p>{t("Issues requiring attention")}</p>
            </div>
            <button className="linkbtn" onClick={() => go("alerts")}>
              {t("View all")} <ArrowRight size={13} />
            </button>
          </div>
          <div className="alert-list">
            {active.slice(0, 3).map((a) => {
              const info = alertInfo(data, a);
              return (
                <button key={a.id} onClick={() => alertOpen(a)}>
                  <AlertIcon a={a} />
                  <span>
                    <strong>{alertTitle(a)}</strong>
                    <small>
                      {t(shortBranch(info.branch))} · {time(info.date)}
                    </small>
                  </span>
                  <Pill value={severityLabel(a)} />
                </button>
              );
            })}
            {!active.length && (
              <Empty>{t("All issues have been resolved.")}</Empty>
            )}
          </div>
          <div className="resolved-foot">
            <CircleCheck size={14} /> {data.alerts.length - active.length}{" "}
            {t("resolved issues")}{" "}
          </div>
        </section>
      </div>
      <section className="panel branch-preview">
        <div className="panel-head">
          <h2>{t("Branch performance")}</h2>
          <button className="linkbtn" onClick={() => go("branches")}>
            {t("All branches")} <ArrowRight size={13} />
          </button>
        </div>
        <div className="branch-preview-grid">
          {branches.map((b) => {
            const items = records.filter((i) => i.branch === b);
            return (
              <button key={b} onClick={() => branchOpen(b)}>
                <span className="flex items-center gap-2">
                  <MapPin size={15} />
                  <strong>{t(shortBranch(b))}</strong>
                  <ArrowUpRight size={14} />
                </span>
                <span className="meter">
                  <i style={{ width: compliance(items) + "%" }} />
                </span>
                <small>
                  {t("{rate} compliance", { rate: percent(compliance(items)) })}
                </small>
              </button>
            );
          })}
        </div>
      </section>
      <OperationsSummary />
      <div className="dashboard-footer">
        <span>{t("SAFORA · Food safety workspace")}</span>
        <span>
          <Clock3 size={12} /> {t("Local demo data")}{" "}
        </span>
      </div>
    </div>
  );
}
