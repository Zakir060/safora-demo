import { useState } from "react";
import Image from "next/image";
import { ClipboardList } from "lucide-react";
import { useOps } from "./context";
import { useLanguage } from "../Language";
import { Modal, Pill } from "../UI";
import { TaskEditor } from "./PeopleTasks";
import { Facts, Action, RecordLink } from "./Controls";
import {
  alertInfo,
  iso,
  logActivity,
  timeline,
  type Task,
} from "@/lib/operations";
import {
  checks,
  tempOK,
  severityLabel,
  type Inspection,
  type Alert,
} from "@/lib/demo";
export function TaskEvidence({ tasks }: { tasks: Task[] }) {
  const { t, num, dateText } = useLanguage(),
    { data } = useOps();
  return (
    <>
      {tasks.map((k) => (
        <section className="evidence-block" key={k.id}>
          <h4>{k.title}</h4>
          {k.previousWork?.map((w, n) => (
            <div key={n} className="prior-work">
              <strong>
                {t("Previous submission")} · {dateText(w.date)}
              </strong>
              <p>{w.notes}</p>
              {w.followup !== undefined && (
                <p>
                  {t("Follow-up temperature")} · {num(w.followup)} °C
                </p>
              )}
              {w.photo && (
                <Image
                  unoptimized
                  src={w.photo}
                  width={240}
                  height={160}
                  alt={t("Photo evidence")}
                />
              )}
            </div>
          ))}
          <p>
            {t("Assigned employee")} ·{" "}
            {data.ops.staff.find((p) => p.id === k.assignee)?.name}
          </p>
          <p>
            {t("Status")} · {t(k.stage)}
            {k.reviewedAt ? " · " + dateText(k.reviewedAt) : ""}
          </p>
          {k.notes && (
            <p>
              {t("Completion notes")} · {k.notes}
            </p>
          )}
          {k.followup !== undefined && (
            <p>
              {t("Follow-up temperature")} · {num(k.followup)} °C
            </p>
          )}
          {k.photo && (
            <Image
              className="detail-photo"
              unoptimized
              width={600}
              height={400}
              src={k.photo}
              alt={t("Photo evidence")}
            />
          )}
        </section>
      ))}
    </>
  );
}
export function CheckRows({ i }: { i: Inspection }) {
  const { t, num } = useLanguage();
  const rows = i.snapshot
    ? i.snapshot.answers.map((a) => ({
        label: a.sample ? t(a.label) : a.label,
        value:
          a.type === "Photo evidence"
            ? ""
            : a.value
              ? ["Temperature input", "Numeric input"].includes(a.type)
                ? num(Number(a.value.replace(",", "."))) +
                  (a.type === "Temperature input" ? " °C" : "")
                : a.sample || a.type === "Pass / Fail" || a.type === "Yes / No"
                  ? t(a.value)
                  : a.value
              : "—",
        ok: !a.failed,
        photo: a.type === "Photo evidence" ? a.value : "",
        skipped: !a.value,
      }))
    : [
        {
          label: t("Refrigerator temperature"),
          value: num(i.temperature ?? 0) + " °C",
          ok: tempOK(i.temperature),
          photo: "",
          skipped: false,
        },
        ...checks.map(([label, good, bad], k) => ({
          label: t(label),
          value: t(i.checks[k] ? good : bad),
          ok: i.checks[k],
          photo: "",
          skipped: false,
        })),
      ];
  return (
    <table className="check-table">
      <tbody>
        {rows.map((r, k) => (
          <tr key={k}>
            <th>{r.label}</th>
            <td>
              {r.photo ? (
                <Image
                  unoptimized
                  width={120}
                  height={90}
                  src={r.photo}
                  alt={t("Photo evidence")}
                />
              ) : (
                r.value
              )}
            </td>
            <td>{t(r.skipped ? "Skipped" : r.ok ? "Passed" : "Failed")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export function IssueDetail({ a, close }: { a: Alert; close: () => void }) {
  const { data, save } = useOps(),
    { t, dateText, time, num, alertTitle, alertDescription, actionText } =
      useLanguage(),
    [task, setTask] = useState(false),
    [action, input] = useState("");
  const info = alertInfo(data, a),
    tasks = data.ops.tasks.filter((k) => k.alert === a.id),
    pending = tasks.some((k) => k.stage !== "Completed"),
    machine = data.ops.machines.find(
      (m) => m.id === (a.equipment || (a.source === "equipment" ? a.ref : "")),
    );
  const affected =
    a.affected ??
    (a.kind === "equipmentTemperature" && machine
      ? data.ops.products.filter(
          (p) => !p.deleted && p.equipment === machine.id,
        )
      : []);
  if (task) return <TaskEditor alert={a} close={() => setTask(false)} />;
  return (
    <Modal title={t("Alert details")} close={close}>
      <div className="detail-title">
        <h3>{alertTitle(a)}</h3>
        <Pill value={severityLabel(a)} />
        <Pill value={a.resolvedAt ? "Resolved" : "Open"} />
      </div>
      <p className="detail-description">{alertDescription(a, info.i)}</p>
      {a.caption && <p>{a.caption}</p>}
      <Facts
        items={[
          ["Branch", t(info.branch)],
          ["Date and time", dateText(info.date) + " · " + time(info.date)],
          ["Employee", info.employee],
          [
            "Related inspection",
            a.inspection && (
              <RecordLink
                page="history"
                id={a.inspection}
                label={a.inspection}
              />
            ),
          ],
          [
            "Related equipment",
            machine && (
              <RecordLink
                page="equipment"
                id={machine.id}
                label={machine.name}
              />
            ),
          ],
          ...(a.source && a.ref
            ? [
                [
                  t("Source record"),
                  <RecordLink
                    key="r"
                    page={a.source}
                    id={a.ref}
                    label={a.ref}
                  />,
                ] as [string, React.ReactNode],
              ]
            : []),
        ]}
      />
      {affected.length > 0 && (
        <>
          <h4>{t("Potentially affected inventory")}</h4>
          <p className="detail-description">
            {t("Assess these batches before deciding on a disposition.")}
          </p>
          <div className="linked-records">
            {affected.map((p) => (
              <RecordLink
                key={p.id}
                page="inventory"
                id={p.id}
                label={p.name + " · " + p.batch}
              />
            ))}
          </div>
        </>
      )}
      <h4>{t("Corrective work")}</h4>
      {tasks.map((k) => (
        <div className="related" key={k.id}>
          <RecordLink page="tasks" id={k.id} label={k.title} />
          <Pill value={k.stage} />
          {k.followup !== undefined && <small>{num(k.followup)} °C</small>}
        </div>
      ))}
      {!a.resolvedAt && (
        <Action onClick={() => setTask(true)}>Create corrective task</Action>
      )}
      {a.resolvedAt ? (
        <div className="corrective">
          <h4>{t("Corrective action")}</h4>
          <p>{actionText(a)}</p>
          <Action
            onClick={async () => {
              await save((d) => {
                const x = d.alerts.find((x) => x.id === a.id)!;
                timeline(x, "Alert reopened", x.action);
                delete x.resolvedAt;
                delete x.action;
                delete x.sampleAction;
                logActivity(d, "Alert reopened", "alerts", a.id, info.branch);
              });
            }}
          >
            Reopen alert
          </Action>
        </div>
      ) : (
        <form
          className="ops-form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!action.trim()) return;
            const ok = await save((d) => {
              if (
                d.ops.tasks.some(
                  (k) => k.alert === a.id && k.stage !== "Completed",
                )
              )
                throw Error("Review linked tasks before resolution.");
              const x = d.alerts.find((x) => x.id === a.id)!;
              x.action = action.trim();
              x.resolvedAt = iso();
              x.sampleAction = false;
              timeline(x, "Alert resolved", x.action);
              logActivity(
                d,
                "Alert resolved",
                "alerts",
                a.id,
                info.branch,
                x.action,
              );
            }, "Alert resolved. Corrective action saved.");
            if (ok) close();
          }}
        >
          <label>
            {t("Corrective action")}
            <textarea
              required
              maxLength={2000}
              value={action}
              onChange={(e) => input(e.target.value)}
            />
          </label>
          {pending && (
            <small>{t("Review linked tasks before resolution.")}</small>
          )}
          <button disabled={!action.trim() || pending} className="primary">
            {t("Mark as resolved")}
          </button>
        </form>
      )}
      <h4>{t("Activity timeline")}</h4>
      <ul className="event-log">
        {(!a.timeline?.length
          ? [
              {
                date: info.date,
                label: "Alert created",
                by: info.employee || "SAFORA",
                detail: "",
              },
              ...(a.resolvedAt
                ? [
                    {
                      date: a.resolvedAt,
                      label: "Alert resolved",
                      by: "Manager",
                      detail: actionText(a),
                    },
                  ]
                : []),
            ]
          : a.timeline
        ).map((e, k) => (
          <li key={k}>
            <strong>{t(e.label)}</strong> ·{" "}
            {e.by === "Manager" ? t("Manager") : e.by}
            <small>
              {dateText(e.date)} · {time(e.date)} {e.detail && " · " + e.detail}
            </small>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
export function HistoryConnections({ i }: { i: Inspection }) {
  const { data, go, role } = useOps(),
    { t } = useLanguage();
  const tasks = data.ops.tasks.filter(
    (k) =>
      k.inspection === i.id ||
      data.alerts.some((a) => a.inspection === i.id && a.id === k.alert),
  );
  const m = data.ops.machines.find((m) => m.id === i.equipment);
  return (
    <>
      {m && (
        <div className="related">
          <span>{t("Related equipment")}</span>
          {role === "Manager" ? (
            <RecordLink page="equipment" id={m.id} label={m.name} />
          ) : (
            m.name
          )}
        </div>
      )}
      {tasks.length > 0 && (
        <>
          <h4>{t("Corrective work")}</h4>
          <TaskEvidence tasks={tasks} />
          {role === "Manager" &&
            tasks.map((k) => (
              <button
                className="linkbtn"
                key={k.id}
                onClick={() => go("tasks", k.id)}
              >
                <ClipboardList size={13} />
                {k.id}
              </button>
            ))}
        </>
      )}
    </>
  );
}
