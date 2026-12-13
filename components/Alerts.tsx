import { useLanguage } from "./Language";
import { flushSync } from "react-dom";
import { CheckRows, HistoryConnections } from "./ops/Workflow";
import { alertInfo } from "@/lib/operations";
import Report from "./Report";
import { Printer } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import {
  ArrowRight,
  ChevronRight,
  MapPin,
  Clock3,
  UserRound,
} from "lucide-react";
import {
  severityLabel,
  Alert,
  Data,
  Inspection,
  passed,
  shortBranch,
} from "@/lib/demo";
import { Pill, Empty, Modal } from "./UI";
import { AlertIcon } from "./Dashboard";
export function Alerts({
  data,
  open,
}: {
  data: Data;
  open: (a: Alert) => void;
}) {
  const { t, dateText, time, alertTitle, alertDescription } = useLanguage();

  const [tab, setTab] = useState("Open"),
    [severity, setSeverity] = useState("");
  const rows = data.alerts.filter(
    (a) =>
      (tab === "All" || (a.resolvedAt ? "Resolved" : "Open") === tab) &&
      (!severity || severityLabel(a) === severity),
  );
  return (
    <>
      <div className="page-heading">
        <h1>{t("Alerts")}</h1>
        <p>{t("Review reported issues and record corrective actions.")}</p>
      </div>
      <section className="panel">
        <div className="tabs-row">
          <div className="tabs">
            {["Open", "Resolved", "All"].map((k) => (
              <button
                key={k}
                className={tab === k ? "on" : ""}
                onClick={() => setTab(k)}
              >
                {t(k)}{" "}
                <span>
                  {
                    data.alerts.filter(
                      (a) =>
                        k === "All" ||
                        (a.resolvedAt ? "Resolved" : "Open") === k,
                    ).length
                  }
                </span>
              </button>
            ))}
          </div>
          <select
            aria-label={t("Alert severity")}
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
          >
            <option value="">{t("All severities")}</option>
            {["Critical", "Warning", "Low"].map((s) => (
              <option key={s} value={s}>
                {t(s)}
              </option>
            ))}
          </select>
        </div>
        <div className="full-alerts">
          {rows.map((a) => {
            const info = alertInfo(data, a),
              i = info.i;
            return (
              <button key={a.id} onClick={() => open(a)}>
                <AlertIcon a={a} />
                <span className="alert-content">
                  <span className="alert-title">
                    <strong>{alertTitle(a)}</strong>
                    <Pill value={severityLabel(a)} />
                  </span>
                  <span className="description">{alertDescription(a, i)}</span>
                  <small>
                    {t(info.branch)} · {info.employee} · {dateText(info.date)} ·{" "}
                    {time(info.date)} · {a.caption || a.inspection || a.ref}
                  </small>
                </span>
                <Pill value={a.resolvedAt ? "Resolved" : "Open"} />
                <ChevronRight size={16} />
              </button>
            );
          })}
          {!rows.length && <Empty>{t("No alerts match this view.")}</Empty>}
        </div>
      </section>
    </>
  );
}
export function InspectionDetail({
  i,
  alerts,
  close,
  viewAlert,
}: {
  i: Inspection;
  alerts: Alert[];
  close: () => void;
  viewAlert?: (a: Alert) => void;
}) {
  const { t, dateText, time, alertTitle, actionText } = useLanguage();
  const [generated, setGenerated] = useState(() => new Date().toISOString());

  return (
    <Modal title={t("Inspection details")} close={close}>
      <div className="detail-title justify-between">
        <h3>{i.id}</h3>
        <Pill value={passed(i) ? "Passed" : "Failed"} />
      </div>
      <div className="detail-meta">
        <span>
          <MapPin />
          {t(i.branch)}
        </span>
        <span>
          <UserRound />
          {i.employee}
        </span>
        <span>
          <Clock3 />
          {dateText(i.date)} · {time(i.date)}
        </span>
      </div>
      <h4>{t("Safety checklist")}</h4>
      <CheckRows i={i} />
      <HistoryConnections i={i} />
      <h4>{t("Notes")}</h4>
      <p className="detail-description">{i.notes || t("No notes added.")}</p>
      {i.photo && (
        <>
          <h4>{t("Inspection photo")}</h4>
          <Image
            unoptimized
            width={900}
            height={675}
            className="detail-photo"
            src={i.photo}
            alt={t("Inspection evidence from {branch}", {
              branch: t(shortBranch(i.branch)),
            })}
          />
        </>
      )}
      {alerts.length > 0 && (
        <>
          <h4>{t("Related alerts")}</h4>
          {alerts.map((a) => (
            <div className="related" key={a.id}>
              {viewAlert ? (
                <button className="linkbtn" onClick={() => viewAlert(a)}>
                  {alertTitle(a)}
                  <ArrowRight size={13} />
                </button>
              ) : (
                <span>{alertTitle(a)}</span>
              )}
              <Pill value={a.resolvedAt ? "Resolved" : "Open"} />
              {a.action && <p>{actionText(a)}</p>}
            </div>
          ))}
        </>
      )}
      <div className="form-actions">
        <button
          className="secondary"
          onClick={() => {
            flushSync(() => setGenerated(new Date().toISOString()));
            window.print();
          }}
        >
          <Printer size={15} />
          {t("Print / Save as PDF")}
        </button>
      </div>
      <Report i={i} alerts={alerts} generated={generated} />
    </Modal>
  );
}
