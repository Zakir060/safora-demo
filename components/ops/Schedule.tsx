import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { branches, dayKey } from "@/lib/demo";
import {
  occurs,
  today,
  uid,
  logActivity,
  scheduledTypes,
  type Schedule as Event,
} from "@/lib/operations";
import { useLanguage } from "../Language";
import { useOps } from "./context";
import {
  Editor,
  Heading,
  Action,
  Facts,
  field,
  options,
  branchField,
  named,
} from "./Controls";
import { Modal } from "../UI";
export function Calendar() {
  const { data, save, target, select, go } = useOps(),
    { t, dateText, dateLabel } = useLanguage(),
    o = data.ops;
  const [mode, setMode] = useState("Month"),
    [anchor, setAnchor] = useState(today()),
    [branch, setBranch] = useState(""),
    [type, setType] = useState(""),
    [draft, setDraft] = useState<Partial<Event> | null>(null);
  const at = new Date(anchor + "T12:00"),
    first = new Date(at);
  if (mode === "Month") first.setDate(1);
  first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
  const days = Array.from({ length: mode === "Month" ? 42 : 7 }, (_, i) => {
    const d = new Date(first);
    d.setDate(d.getDate() + i);
    return d;
  });
  const selected = o.events.find((e) => e.id === target.id);
  const fixed = [
    ...o.products
      .filter((p) => !p.deleted)
      .map((p) => ({
        id: p.id,
        title: p.name,
        type: "Expiration date",
        branch: p.branch,
        date: p.expires,
        page: "inventory",
      })),
    ...o.machines
      .filter((m) => !m.archived)
      .map((m) => ({
        id: m.id,
        title: m.name,
        type: "Maintenance",
        branch: m.branch,
        date: m.nextMaintenance,
        page: "equipment",
      })),
    ...o.tasks.map((k) => ({
      id: k.id,
      title: k.title,
      type: "Task deadline",
      branch: k.branch,
      date: k.due,
      page: "tasks",
    })),
  ];
  const types = [
    ...scheduledTypes,
    "Expiration date",
    "Maintenance",
    "Task deadline",
  ];
  function shift(n: number) {
    const d = new Date(at);
    if (mode === "Month") {
      d.setDate(1);
      d.setMonth(d.getMonth() + n);
    } else d.setDate(d.getDate() + n * 7);
    setAnchor(dayKey(d));
  }
  return (
    <>
      <Heading
        title="Calendar"
        desc="Schedule inspections and cleaning alongside deadlines and service dates."
        action="Schedule event"
        click={() =>
          setDraft({
            date: anchor,
            type: "Scheduled inspection",
            repeat: "Once",
          })
        }
      />
      <section className="panel">
        <div className="ops-tools">
          <button
            aria-label={t("Previous")}
            className="iconbtn"
            onClick={() => shift(-1)}
          >
            <ChevronLeft size={17} />
          </button>
          <strong>{dateText(anchor + "T12:00")}</strong>
          <button
            aria-label={t("Next")}
            className="iconbtn"
            onClick={() => shift(1)}
          >
            <ChevronRight size={17} />
          </button>
          <Action onClick={() => setAnchor(today())}>Today</Action>
          <div className="tabs">
            {["Week", "Month"].map((s) => (
              <button
                key={s}
                className={mode === s ? "on" : ""}
                onClick={() => setMode(s)}
              >
                {t(s)}
              </button>
            ))}
          </div>
          <select
            aria-label={t("Branch filter")}
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
          >
            <option value="">{t("All branches")}</option>
            {branches.map((b) => (
              <option key={b} value={b}>
                {t(b)}
              </option>
            ))}
          </select>
          <select
            aria-label={t("Event type")}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">{t("All categories")}</option>
            {types.map((s) => (
              <option key={s} value={s}>
                {t(s)}
              </option>
            ))}
          </select>
        </div>
        <div className="calendar-scroll">
          <div className="calendar-grid">
            {days.slice(0, 7).map((d) => (
              <strong key={+d}>{dateLabel(d, "weekday")}</strong>
            ))}
            {days.map((d) => {
              const date = dayKey(d),
                events = [
                  ...fixed.filter((e) => e.date === date),
                  ...o.events
                    .filter((e) => occurs(e, date))
                    .map((e) => ({ ...e, page: "calendar" })),
                ].filter(
                  (e) =>
                    (!branch || e.branch === branch) &&
                    (!type || e.type === type),
                );
              return (
                <section key={date} className={date === today() ? "today" : ""}>
                  <button
                    className="date-btn"
                    onClick={() =>
                      setDraft({
                        date,
                        branch,
                        type: "Scheduled inspection",
                        repeat: "Once",
                      })
                    }
                  >
                    {d.getDate()}
                  </button>
                  {events.map((e) => (
                    <button
                      title={t(e.type) + " · " + e.title}
                      key={e.id}
                      className={"cal-event tone-" + types.indexOf(e.type)}
                      onClick={() =>
                        e.page === "calendar" ? select(e.id) : go(e.page, e.id)
                      }
                    >
                      {e.title}
                    </button>
                  ))}
                </section>
              );
            })}
          </div>
        </div>
      </section>
      {selected && !draft && (
        <Modal title={selected.title} close={() => select()}>
          <Facts
            items={[
              ["Branch", t(selected.branch)],
              ["Event type", t(selected.type)],
              ["Date", dateText(selected.date + "T12:00")],
              ["Recurrence", t(selected.repeat)],
              [
                "Assigned employee",
                o.staff.find((p) => p.id === selected.assignee)?.name,
              ],
            ]}
          />
          <Action onClick={() => setDraft(selected)}>Edit event</Action>
        </Modal>
      )}
      {draft && (
        <Editor
          title={draft.id ? "Edit event" : "Schedule event"}
          initial={draft}
          close={() => setDraft(null)}
          fields={(v) => [
            field("title", "Event title"),
            options("type", "Event type", scheduledTypes),
            branchField(),
            field("date", "Start date", "date"),
            options("repeat", "Recurrence", [
              "Once",
              "Daily",
              "Weekly",
              "Monthly",
            ]),
            options(
              "assignee",
              "Assigned employee",
              named(o.staff.filter((p) => p.active && p.branch === v.branch)),
              v.type !== "Scheduled inspection",
            ),
          ]}
          submit={(v) =>
            save((d) => {
              const e = {
                id: draft.id || uid("EV"),
                title: v.title,
                type: v.type,
                branch: v.branch,
                date: v.date,
                repeat: v.repeat,
                assignee: v.assignee || "",
              };
              if (draft.id) {
                const obsolete = new Set<string>();
                for (const job of d.ops.tasks.filter(
                  (k) =>
                    k.eventId === e.id &&
                    k.stage === "To do" &&
                    k.due >= today(),
                )) {
                  if (e.type === "Scheduled inspection" || !occurs(e, job.due))
                    obsolete.add(job.id);
                  else
                    Object.assign(job, {
                      title: e.title,
                      branch: e.branch,
                      assignee: e.assignee,
                    });
                }
                d.ops.tasks = d.ops.tasks.filter((k) => !obsolete.has(k.id));
                d.ops.notifications = d.ops.notifications.filter(
                  (n) => !(n.page === "tasks" && obsolete.has(n.id)),
                );
                Object.assign(
                  d.ops.events.find((x) => x.id === draft.id)!,
                  e,
                );
              } else d.ops.events.push(e);
              logActivity(
                d,
                "Event scheduled",
                "calendar",
                e.id,
                e.branch,
                e.title,
              );
            })
          }
        />
      )}
    </>
  );
}
