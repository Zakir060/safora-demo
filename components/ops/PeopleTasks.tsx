import { useState } from "react";
import Image from "next/image";
import { useOps } from "./context";
import { useLanguage } from "../Language";
import { Modal, Pill, Empty } from "../UI";
import {
  Editor,
  Grid,
  Heading,
  Action,
  Facts,
  options,
  field,
  branchField,
  named,
  RecordLink,
} from "./Controls";
import {
  uid,
  iso,
  today,
  logActivity,
  overdue,
  taskStages,
  timeline,
  alertInfo,
  cold,
  type Task,
} from "@/lib/operations";
import { type Alert } from "@/lib/demo";
export function People() {
  const { data, target, select, save } = useOps(),
    { t } = useLanguage(),
    o = data.ops,
    [edit, setEdit] = useState(false),
    p = o.staff.find((x) => x.id === target.id);
  const history = data.inspections.filter(
      (i) =>
        p &&
        (i.employeeId === p.id ||
          (!i.employeeId &&
            (i.employee === p.name || p.previousNames?.includes(i.employee)))),
    ),
    tasks = o.tasks.filter((t) => t.assignee === p?.id);
  return (
    <>
      <Heading
        title="Employees"
        desc="Manage branch assignments and review employee activity."
        action="Add employee"
        click={() => {
          select();
          setEdit(true);
        }}
      />
      <Grid
        key={target.filter}
        initial={target.filter}
        headers={["Employee", "Role", "Branch", "Assigned tasks", "Status"]}
        states={["Active", "Inactive"]}
        open={select}
        rows={o.staff.map((p) => ({
          id: p.id,
          branch: p.branch,
          states: [p.active ? "Active" : "Inactive"],
          search: p.name + " " + p.id + " " + t(p.role),
          cells: [
            p.name,
            t(p.role),
            t(p.branch),
            o.tasks.filter(
              (k) => k.assignee === p.id && k.stage !== "Completed",
            ).length,
            <Pill key="s" value={p.active ? "Active" : "Inactive"} />,
          ],
        }))}
      />
      {p && !edit && (
        <Modal title={p.name} close={() => select()}>
          <p className="record-id">{p.id}</p>
          <Facts
            items={[
              ["Role", t(p.role)],
              ["Branch", t(p.branch)],
              ["Status", t(p.active ? "Active" : "Inactive")],
              [
                "Completed",
                tasks.filter((t) => t.stage === "Completed").length.toString(),
              ],
            ]}
          />
          <h4>{t("Assigned tasks")}</h4>
          <div className="linked-records">
            {tasks.length === 0 && <p>{t("No assigned tasks.")}</p>}
            {tasks.map((k) => (
              <RecordLink
                key={k.id}
                page="tasks"
                id={k.id}
                label={k.title + " · " + t(k.stage)}
              />
            ))}
          </div>
          <h4>{t("Inspection history")}</h4>
          <div className="linked-records">
            {history.length === 0 && <p>{t("No inspections yet.")}</p>}
            {history.map((i) => (
              <RecordLink key={i.id} page="history" id={i.id} label={i.id} />
            ))}
          </div>
          <Action onClick={() => setEdit(true)}>Edit employee</Action>
        </Modal>
      )}
      {edit && (
        <Editor
          title={p ? "Edit employee" : "Add employee"}
          close={() => setEdit(false)}
          initial={
            p
              ? { ...p, status: p.active ? "Active" : "Inactive" }
              : { role: "Kitchen employee", status: "Active" }
          }
          fields={[
            field("name", "Full name"),
            options("role", "Role", [
              "Kitchen employee",
              "Shift supervisor",
              "Chef",
              "Manager",
            ]),
            branchField(),
            options("status", "Status", ["Active", "Inactive"]),
          ]}
          submit={(v) =>
            save((d) => {
              const id = p?.id ?? uid("EMP"),
                entry = {
                  id,
                  name: v.name.trim(),
                  previousNames:
                    p && p.name !== v.name.trim()
                      ? Array.from(
                          new Set([...(p.previousNames || []), p.name]),
                        )
                      : p?.previousNames,
                  role: v.role,
                  branch: v.branch,
                  active: v.status === "Active",
                };
              if (p)
                Object.assign(
                  d.ops.staff.find((x) => x.id === id)!,
                  entry,
                );
              else d.ops.staff.push(entry);
              logActivity(
                d,
                "Employee updated",
                "employees",
                id,
                v.branch,
                v.name,
              );
            })
          }
        />
      )}
    </>
  );
}
export function TaskEditor({
  task,
  alert,
  close,
}: {
  task?: Task;
  alert?: Alert;
  close: () => void;
}) {
  const { data, save } = useOps(),
    { alertTitle } = useLanguage(),
    o = data.ops,
    branch = alert ? alertInfo(data, alert).branch : undefined;
  const initial = task ?? {
    title: alert ? alertTitle(alert) : "",
    branch: branch || o.staff[0]?.branch,
    priority: "Normal",
    due: today(),
    alert: alert?.id || "",
    inspection: alert?.inspection || "",
    equipment:
      alert?.equipment ||
      (alert?.source === "equipment" ? alert.ref : "") ||
      "",
  };
  return (
    <Editor
      title={
        task ? "Edit task" : alert ? "Create corrective task" : "Create task"
      }
      initial={initial}
      close={close}
      fields={(v) => [
        field("title", "Task title"),
        field("description", "Description", "textarea", false),
        branchField(),
        options(
          "assignee",
          "Assigned employee",
          named(o.staff.filter((p) => p.active && p.branch === v.branch)),
        ),
        options("priority", "Priority", ["Low", "Normal", "High"]),
        field("due", "Due date", "date"),
        options(
          "inspection",
          "Related inspection",
          data.inspections
            .filter((i) => i.branch === v.branch)
            .map((i) => i.id),
          false,
        ),
        options(
          "alert",
          "Related alert",
          data.alerts
            .filter((a) => alertInfo(data, a).branch === v.branch)
            .map((a) => ({
              value: a.id,
              label: alertTitle(a) + " · " + a.id,
              literal: true,
            })),
          false,
        ),
        options(
          "equipment",
          "Related equipment",
          named(o.machines.filter((m) => !m.archived && m.branch === v.branch)),
          false,
        ),
      ]}
      submit={(v) =>
        save((d) => {
          const a = d.alerts.find((x) => x.id === v.alert),
            equipment = v.equipment || a?.equipment || "",
            inspection = v.inspection || a?.inspection || "";
          if (
            (a?.inspection && inspection !== a.inspection) ||
            (a?.equipment && equipment !== a.equipment)
          )
            throw Error("Use the records linked to this alert.");
          const id = task?.id ?? uid("TASK"),
            fields = {
              id,
              title: v.title.trim(),
              description: v.description || "",
              branch: v.branch,
              assignee: v.assignee,
              priority: v.priority,
              due: v.due,
              inspection,
              alert: v.alert || "",
              equipment,
            };
          if (task)
            Object.assign(
              d.ops.tasks.find((k) => k.id === id)!,
              fields,
            );
          else
            d.ops.tasks.unshift({
              ...fields,
              stage: "To do",
              created: iso(),
              notes: "",
              photo: "",
            });
          if (a)
            timeline(
              a,
              "Task assigned",
              v.title +
                " · " +
                d.ops.staff.find((s) => s.id === v.assignee)?.name,
            );
          logActivity(d, "Task assigned", "tasks", id, v.branch, v.title);
        })
      }
    />
  );
}
export function Tasks() {
  const { data, role, person, target, select, save } = useOps(),
    { t, dateText, num } = useLanguage(),
    o = data.ops,
    [view, setView] = useState("Board"),
    [form, setForm] = useState(""),
    [q, setQ] = useState(""),
    [branch, setBranch] = useState("");
  const all = o.tasks.filter(
      (k) => role === "Manager" || k.assignee === person?.id,
    ),
    k = all.find((x) => x.id === target.id),
    close = () => setForm("");
  const list = all.filter(
    (k) =>
      (target.filter !== "Pending tasks" || k.stage !== "Completed") &&
      (!branch || k.branch === branch) &&
      k.title.toLowerCase().includes(q.toLowerCase()),
  );
  const transition = async (
    stage: Task["stage"],
    details?: { notes: string; photo: string; followup?: number },
  ) => {
    if (!k) return false;
    return save((d) => {
      const job = d.ops.tasks.find((j) => j.id === k.id)!;
      if (
        job.stage !== k.stage ||
        (role === "Employee" && job.assignee !== person?.id)
      )
        throw Error("This record has changed. Please review it again.");
      if (
        stage === "In progress" &&
        ["Completed", "Awaiting review"].includes(job.stage)
      ) {
        (job.previousWork ??= []).push({
          date: job.reviewedAt || iso(),
          stage: job.stage,
          notes: job.notes,
          photo: job.photo,
          followup: job.followup,
        });
        job.notes = "";
        job.photo = "";
        delete job.followup;
      }
      job.stage = stage;
      if (details) Object.assign(job, details);
      if (stage === "Completed") job.reviewedAt = iso();
      else delete job.reviewedAt;
      const a = d.alerts.find((a) => a.id === job.alert);
      if (a)
        timeline(
          a,
          stage,
          job.title + (details ? " · " + details.notes : ""),
          role === "Employee" ? person!.name : "Manager",
        );
      if (details?.followup !== undefined) {
        const m = d.ops.machines.find((m) => m.id === job.equipment);
        if (m)
          m.readings.unshift({
            date: iso(),
            value: details.followup,
            by: person?.name || "Manager",
            task: job.id,
          });
      }
      logActivity(d, stage, "tasks", job.id, job.branch, job.title);
    });
  };
  return (
    <>
      <Heading
        title="Tasks"
        desc={
          role === "Manager"
            ? "Assign corrective work and review submitted evidence."
            : "Complete your assigned work and submit it for review."
        }
        action={role === "Manager" ? "Create task" : undefined}
        click={() => {
          select();
          setForm("edit");
        }}
      />
      <div className="ops-tools panel">
        <div className="tabs">
          {["Board", "List"].map((s) => (
            <button
              key={s}
              className={view === s ? "on" : ""}
              onClick={() => setView(s)}
            >
              {t(s)}
            </button>
          ))}
        </div>
        <input
          aria-label={t("Search tasks")}
          placeholder={t("Search tasks")}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          value={branch}
          aria-label={t("Branch filter")}
          onChange={(e) => setBranch(e.target.value)}
        >
          <option value="">{t("All branches")}</option>
          {Array.from(new Set(all.map((k) => k.branch))).map((b) => (
            <option key={b} value={b}>
              {t(b)}
            </option>
          ))}
        </select>
      </div>
      {view === "Board" ? (
        <div className="kanban">
          {taskStages.map((stage) => (
            <section key={stage}>
              <h3>
                {t(stage)}{" "}
                <small>{list.filter((k) => k.stage === stage).length}</small>
              </h3>
              {list
                .filter((k) => k.stage === stage)
                .map((k) => (
                  <button
                    className="panel task-card"
                    key={k.id}
                    onClick={() => select(k.id)}
                  >
                    <Pill value={k.priority} />
                    <strong>{k.title}</strong>
                    <small>
                      {o.staff.find((s) => s.id === k.assignee)?.name}
                    </small>
                    <small>
                      {dateText(k.due + "T12:00")}
                      {overdue(k) ? " · " + t("Overdue") : ""}
                    </small>
                  </button>
                ))}
              {!list.some((k) => k.stage === stage) && (
                <small>{t("No tasks in this stage.")}</small>
              )}
            </section>
          ))}
        </div>
      ) : (
        <Grid
          headers={[
            "Task",
            "Assigned employee",
            "Due date",
            "Priority",
            "Status",
          ]}
          open={select}
          rows={list.map((k) => ({
            id: k.id,
            search: k.title,
            cells: [
              k.title,
              o.staff.find((s) => s.id === k.assignee)?.name,
              dateText(k.due + "T12:00"),
              t(k.priority),
              t(k.stage),
            ],
          }))}
        />
      )}
      {!all.length && <Empty>{t("No assigned tasks.")}</Empty>}
      {k && !form && (
        <Modal title={k.title} close={() => select()}>
          <p className="record-id">
            {k.id} · {t(k.stage)}
          </p>
          <Facts
            items={[
              ["Branch", t(k.branch)],
              [
                "Assigned employee",
                o.staff.find((p) => p.id === k.assignee)?.name,
              ],
              ["Priority", t(k.priority)],
              ["Due date", dateText(k.due + "T12:00")],
              ["Created date", dateText(k.created)],
              ["Description", k.description],
              [
                "Related inspection",
                k.inspection && (
                  <RecordLink
                    page="history"
                    id={k.inspection}
                    label={k.inspection}
                  />
                ),
              ],
              [
                "Related alert",
                k.alert &&
                  (role === "Manager" ? (
                    <RecordLink page="alerts" id={k.alert} label={k.alert} />
                  ) : (
                    k.alert
                  )),
              ],
              [
                "Related equipment",
                o.machines.find((m) => m.id === k.equipment)?.name,
              ],
              ["Completion notes", k.notes],
              [
                "Follow-up temperature",
                k.followup !== undefined ? num(k.followup) + " °C" : "—",
              ],
            ]}
          />
          {k.photo && (
            <Image
              unoptimized
              src={k.photo}
              width={800}
              height={560}
              className="detail-photo"
              alt={t("Photo evidence")}
            />
          )}
          <div className="ops-actions">
            {role === "Manager" ? (
              <>
                <Action onClick={() => setForm("edit")}>Edit task</Action>
                {k.stage === "Awaiting review" && (
                  <Action onClick={() => transition("Completed")}>
                    Approve work
                  </Action>
                )}
                {["Awaiting review", "Completed"].includes(k.stage) && (
                  <Action onClick={() => transition("In progress")}>
                    Reopen task
                  </Action>
                )}
              </>
            ) : (
              <>
                {k.stage === "To do" && (
                  <Action onClick={() => transition("In progress")}>
                    Start task
                  </Action>
                )}
                {k.stage === "In progress" && (
                  <Action onClick={() => setForm("submit")}>
                    Submit for review
                  </Action>
                )}
              </>
            )}
          </div>
        </Modal>
      )}
      {form === "edit" && role === "Manager" && (
        <TaskEditor task={k} close={close} />
      )}
      {k && form === "submit" && (
        <Editor
          title="Submit for review"
          fields={[
            field("notes", "Completion notes", "textarea"),
            ...(o.machines.some((m) => m.id === k.equipment && cold(m))
              ? [
                  field(
                    "followup",
                    "Follow-up temperature",
                    "number",
                    !!k.alert,
                  ),
                ]
              : []),
            field("photo", "Photo evidence", "photo", false),
          ]}
          initial={{ notes: k.notes, photo: k.photo, followup: k.followup }}
          close={close}
          submit={(v) =>
            transition("Awaiting review", {
              notes: v.notes,
              photo: v.photo || "",
              followup: v.followup ? +v.followup : undefined,
            })
          }
        />
      )}
    </>
  );
}
