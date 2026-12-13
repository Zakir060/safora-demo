import { useOps } from "./ops/context";
import { useLanguage } from "./Language";
import { useState } from "react";
import {
  Download,
  Search,
  ChevronRight,
  MapPin,
  ClipboardList,
  CalendarClock,
  ArrowRight,
} from "lucide-react";
import {
  severityLabel,
  Data,
  Inspection,
  branches,
  passed,
  dayKey,
  downloadCSV,
  alertState,
  compliance,
  shortBranch,
} from "@/lib/demo";
import { Pill, Empty } from "./UI";
export function History({
  data,
  initialBranch,
  open,
  notify,
}: {
  data: Data;
  initialBranch: string;
  open: (i: Inspection) => void;
  notify: (s: string) => void;
}) {
  const { t, dateText, time, num, locale } = useLanguage();

  const { target } = useOps();
  const [q, setQ] = useState(""),
    [branch, setBranch] = useState(initialBranch),
    [result, setResult] = useState(target.filter === "Passed" ? "Passed" : ""),
    [date, setDate] = useState(
      target.filter === "Today" ? dayKey(new Date()) : "",
    ),
    [status, setStatus] = useState(""),
    [page, setPage] = useState(1);
  const rows = data.inspections.filter(
    (i) =>
      (!branch || i.branch === branch) &&
      (!result || result === (passed(i) ? "Passed" : "Failed")) &&
      (!date || dayKey(new Date(i.date)) === date) &&
      (!status || alertState(data.alerts, i.id) === status) &&
      [i.id, i.branch, t(i.branch), i.employee]
        .join(" ")
        .toLocaleLowerCase(locale)
        .includes(q.trim().toLocaleLowerCase(locale)),
  );
  const max = Math.max(1, Math.ceil(rows.length / 10)),
    current = Math.min(page, max);
  return (
    <>
      <div className="page-heading heading-action">
        <div>
          <h1>{t("Inspection history")}</h1>
          <p>{t("Review inspection results and related alerts.")}</p>
        </div>
        <button
          className="secondary"
          disabled={!rows.length}
          onClick={() => {
            downloadCSV([
              [
                "Inspection ID",
                "Branch",
                "Employee",
                "Date and time",
                "Result",
                "Alert status",
                "Temperature (°C)",
                "Notes",
              ].map((key) => t(key)),
              ...rows.map((i) => [
                i.id,
                t(i.branch),
                i.employee,
                dateText(i.date) + " " + time(i.date),
                t(passed(i) ? "Passed" : "Failed"),
                t(alertState(data.alerts, i.id)),
                i.snapshot &&
                !i.snapshot.answers.some(
                  (q) => q.type === "Temperature input" && q.value,
                )
                  ? ""
                  : num(i.temperature ?? 0),
                i.notes,
              ]),
            ]);
            notify("Inspection CSV exported.");
          }}
        >
          <Download size={15} />
          {t("Export CSV")}{" "}
        </button>
      </div>
      <section className="panel">
        <div className="filters">
          <label className="search">
            <Search size={16} />
            <input
              aria-label={t("Search inspections")}
              placeholder={t("Search by ID, branch, or employee")}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <div className="filter-row">
            {[
              {
                label: "Branch",
                value: branch,
                set: setBranch,
                choices: branches,
                all: "All branches",
              },
              {
                label: "Result",
                value: result,
                set: setResult,
                choices: ["Passed", "Failed"],
                all: "All results",
              },
              {
                label: "Alert status",
                value: status,
                set: setStatus,
                choices: ["Open", "Resolved", "None"],
                all: "All statuses",
              },
            ].map(({ label, value, set, choices, all }) => (
              <label key={t(label)}>
                {t(label)}
                <select
                  aria-label={t(label)}
                  value={value}
                  onChange={(e) => {
                    set(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">{t(all)}</option>
                  {choices.map((v) => (
                    <option key={v} value={v}>
                      {t(v)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <label>
              {t("Date")}{" "}
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setPage(1);
                }}
              />
            </label>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Inspection ID",
                  "Branch",
                  "Employee",
                  "Date and time",
                  "Result",
                  "Alert status",
                  "",
                ].map((h, k) => (
                  <th key={k}>{t(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice((current - 1) * 10, current * 10).map((i) => (
                <tr key={i.id} onClick={() => open(i)}>
                  <td>
                    <strong>{i.id}</strong>
                  </td>
                  <td>{t(shortBranch(i.branch))}</td>
                  <td>{i.employee}</td>
                  <td>
                    {dateText(i.date)}
                    <small>{time(i.date)}</small>
                  </td>
                  <td>
                    <Pill value={passed(i) ? "Passed" : "Failed"} />
                  </td>
                  <td>{t(alertState(data.alerts, i.id))}</td>
                  <td>
                    <button
                      aria-label={t("Open {id}", { id: i.id })}
                      className="rowbtn"
                      onClick={(e) => {
                        e.stopPropagation();
                        open(i);
                      }}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <Empty>
            {t("No matching inspections. Try another search or filter.")}
          </Empty>
        )}
        <div className="pagination">
          <small>
            {t(
              rows.length === 1 ? "{count} inspection" : "{count} inspections",
              { count: num(rows.length) },
            )}
          </small>
          <div>
            <button
              className="secondary compact"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              {t("Previous")}{" "}
            </button>
            <small>
              {current} / {max}
            </small>
            <button
              className="secondary compact"
              disabled={current === max}
              onClick={() => setPage(current + 1)}
            >
              {t("Next")}{" "}
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
export function Branches({
  data,
  records,
}: {
  data: Data;
  records: (b: string) => void;
}) {
  const { t, dateText, time, percent } = useLanguage();

  return (
    <>
      <div className="page-heading">
        <h1>{t("Branches")}</h1>
        <p>{t("Monitor safety performance across your Baku locations.")}</p>
      </div>
      <div className="branch-cards">
        {branches.map((b) => {
          const rows = data.inspections.filter((i) => i.branch === b),
            ids = new Set(rows.map((i) => i.id)),
            open = data.alerts.filter(
              (a) => !a.resolvedAt && (ids.has(a.inspection) || a.branch === b),
            ),
            status = open.some((a) => severityLabel(a) === "Critical")
              ? "Critical"
              : open.length
                ? "Attention"
                : "On track";
          return (
            <article className="panel branch-card" key={b}>
              <div className="flex justify-between items-center">
                <span className="icon-tile mint">
                  <MapPin size={19} />
                </span>
                <Pill value={status} />
              </div>
              <h2>{t(b)}</h2>
              <small>{t("Food safety compliance")}</small>
              <b className="branch-score">{percent(compliance(rows))}</b>
              <div className="meter">
                <i style={{ width: compliance(rows) + "%" }} />
              </div>
              <dl>
                <dt>
                  <CalendarClock size={14} />
                  {t("Latest inspection")}{" "}
                </dt>
                <dd>
                  {rows[0]
                    ? dateText(rows[0].date) + " · " + time(rows[0].date)
                    : t("No inspections")}
                </dd>
                <dt>
                  <ClipboardList size={14} />
                  {t("Active alerts")}{" "}
                </dt>
                <dd>{open.length}</dd>
              </dl>
              <button className="linkbtn" onClick={() => records(b)}>
                {t("View inspections")} <ArrowRight size={14} />
              </button>
            </article>
          );
        })}
      </div>
    </>
  );
}
