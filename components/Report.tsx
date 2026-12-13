import { CheckRows, TaskEvidence } from "./ops/Workflow";
import { useOps } from "./ops/context";
import { createPortal } from "react-dom";
import Image from "next/image";
import { ShieldCheck } from "lucide-react";
import { type Inspection, type Alert, passed, severityLabel } from "@/lib/demo";
import { useLanguage } from "./Language";
export default function Report({
  i,
  alerts,
  generated,
}: {
  i: Inspection;
  alerts: Alert[];
  generated: string;
}) {
  const { t, dateText, time, alertTitle, alertDescription, actionText } =
    useLanguage();
  const { data } = useOps();
  const tasks = data.ops.tasks.filter(
    (k) => k.inspection === i.id || alerts.some((a) => a.id === k.alert),
  );
  return createPortal(
    <article className="print-report">
      <header>
        <span className="report-brand">
          <ShieldCheck size={27} />
          SAFORA
        </span>
        <h1>{t("Food safety inspection report")}</h1>
        <p>{i.id}</p>
      </header>
      <dl>
        {[
          ["Branch", t(i.branch)],
          ["Employee name", i.employee],
          ["Date and time", dateText(i.date) + " · " + time(i.date)],
          ["Final inspection result", t(passed(i) ? "Passed" : "Failed")],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{t(label)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h2>{t("Safety checklist")}</h2>
      {i.snapshot && (
        <p>{i.snapshot.sample ? t(i.snapshot.name) : i.snapshot.name}</p>
      )}
      <CheckRows i={i} />
      {i.equipment && (
        <p>
          {t("Equipment")} ·{" "}
          {data.ops.machines.find((m) => m.id === i.equipment)?.name}
        </p>
      )}
      {tasks.length > 0 && (
        <>
          <h2>{t("Corrective work")}</h2>
          <TaskEvidence tasks={tasks} />
        </>
      )}
      <h2>{t("Notes")}</h2>
      <p>{i.notes || t("No notes added.")}</p>
      {i.photo && (
        <figure>
          <h2>{t("Photo evidence")}</h2>
          <Image
            loading="eager"
            unoptimized
            src={i.photo}
            width={900}
            height={675}
            alt={t("Inspection photo")}
          />
        </figure>
      )}
      <h2>{t("Related alerts")}</h2>
      {alerts.length ? (
        alerts.map((a) => (
          <section className="print-issue" key={a.id}>
            <h3>{alertTitle(a)}</h3>
            {a.caption && <p>{a.caption}</p>}
            {a.affected?.length ? (
              <p>
                {t("Potentially affected inventory")} ·{" "}
                {a.affected
                  .map((p) => p.name + " (" + p.batch + ")")
                  .join(", ")}
              </p>
            ) : null}
            <p>{alertDescription(a, i)}</p>
            <p>
              {t("Alert severity")} · {t(severityLabel(a))} &nbsp; | &nbsp;{" "}
              {t("Alert status")} · {t(a.resolvedAt ? "Resolved" : "Open")}
            </p>
            {a.resolvedAt && (
              <p>
                {t("Resolved")} · {dateText(a.resolvedAt)} ·{" "}
                {time(a.resolvedAt)}
              </p>
            )}
            {a.action && (
              <p>
                <strong>{t("Corrective action")}</strong> · {actionText(a)}
              </p>
            )}
          </section>
        ))
      ) : (
        <p>{t("No related alerts.")}</p>
      )}
      <footer>
        <p>
          {t("Report generated")} · {dateText(generated)} · {time(generated)}
        </p>
        <p>
          {t("Prototype-generated report. For university demonstration only.")}{" "}
          {t("This report is not an official regulatory certificate.")}
        </p>
      </footer>
    </article>,
    document.body,
  );
}
