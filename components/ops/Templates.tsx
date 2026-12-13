import { useState } from "react";
import { ArrowUp, ArrowDown, Trash2, Plus } from "lucide-react";
import { useOps } from "./context";
import { useLanguage } from "../Language";
import { branches } from "@/lib/demo";
import {
  qTypes,
  question,
  uid,
  logActivity,
  type Template,
  type Question,
} from "@/lib/operations";
import { Modal } from "../UI";
import { Action, Confirm, Grid, Heading } from "./Controls";
export function Templates() {
  const { data, target, select, save } = useOps(),
    { t } = useLanguage(),
    [draft, setDraft] = useState<Template | null>(null),
    [confirm, setConfirm] = useState(false),
    [error, setError] = useState("");
  const o = data.ops,
    selected = o.templates.find((x) => x.id === target.id);
  const patch = (id: string, values: Partial<Question>) =>
    setDraft(
      (d) =>
        d && {
          ...d,
          questions: d.questions.map((q) =>
            q.id === id ? { ...q, ...values } : q,
          ),
        },
    );
  const edit = (x: Template) => {
    setError("");
    setDraft(structuredClone(x));
  };
  return (
    <>
      <Heading
        title="Checklist builder"
        desc="Design branch checklists and define which answers need attention."
        action="Create template"
        click={() =>
          edit({
            id: uid("TPL"),
            name: "",
            branches: [...branches],
            archived: false,
            questions: [question("", "Yes / No", { fail: "No" })],
          })
        }
      />
      <Grid
        headers={["Template", "Branches", "Questions", "Status"]}
        states={["Active", "Archived"]}
        rows={o.templates.map((x) => ({
          id: x.id,
          search: x.name,
          states: [x.archived ? "Archived" : "Active"],
          cells: [
            x.sample ? t(x.name) : x.name,
            x.branches.map((b) => t(b)).join(", "),
            x.questions.length,
            t(x.archived ? "Archived" : "Active"),
          ],
        }))}
        open={select}
      />
      {selected && !draft && !confirm && (
        <Modal
          title={selected.sample ? t(selected.name) : selected.name}
          close={() => select()}
        >
          <div className="event-log">
            {selected.questions.map((q) => (
              <p key={q.id}>
                <strong>{q.sample ? t(q.label) : q.label}</strong>
                <small>
                  {t(q.type)} · {t(q.required ? "Required" : "Optional")}
                </small>
              </p>
            ))}
          </div>
          <div className="ops-actions">
            <Action onClick={() => edit(selected)}>Edit template</Action>
            <Action
              onClick={() =>
                edit({
                  ...selected,
                  id: uid("TPL"),
                  name:
                    (selected.sample ? t(selected.name) : selected.name) +
                    " · " +
                    t("Copy"),
                  sample: false,
                  archived: false,
                })
              }
            >
              Duplicate
            </Action>
            {!selected.archived && (
              <Action danger onClick={() => setConfirm(true)}>
                Archive
              </Action>
            )}
          </div>
        </Modal>
      )}
      {selected && confirm && (
        <Confirm
          title="Archive template?"
          close={() => setConfirm(false)}
          confirm={() =>
            save((d) => {
              d.ops.templates.find((x) => x.id === selected.id)!.archived =
                true;
            })
          }
        />
      )}
      {draft && (
        <Modal title={t("Checklist builder")} close={() => setDraft(null)}>
          <form
            className="ops-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (
                !draft.name.trim() ||
                !draft.branches.length ||
                !draft.questions.length ||
                draft.questions.some(
                  (q) =>
                    !q.label.trim() ||
                    (q.min !== undefined &&
                      q.max !== undefined &&
                      q.min > q.max) ||
                    (q.type === "Multiple choice" &&
                      (!q.choices.length ||
                        q.choices.some((c) => !c.trim()) ||
                        new Set(q.choices).size !== q.choices.length ||
                        (!!q.fail && !q.choices.includes(q.fail)))),
                )
              ) {
                setError(
                  "Check the template name, branches, questions, choices, and limits.",
                );
                return;
              }
              if (
                await save((d) => {
                  const idx = d.ops.templates.findIndex(
                    (x) => x.id === draft.id,
                  );
                  if (idx < 0) d.ops.templates.unshift(draft);
                  else d.ops.templates[idx] = draft;
                  logActivity(
                    d,
                    "Template saved",
                    "templates",
                    draft.id,
                    "",
                    draft.name,
                  );
                })
              ) {
                select(draft.id);
                setDraft(null);
              }
            }}
          >
            <label>
              {t("Template name")}
              <input
                value={draft.sample ? t(draft.name) : draft.name}
                onChange={(e) =>
                  setDraft({ ...draft, name: e.target.value, sample: false })
                }
              />
            </label>
            <fieldset className="branch-choices">
              <legend>{t("Assigned branches")}</legend>
              {branches.map((b) => (
                <label key={b}>
                  <input
                    type="checkbox"
                    checked={draft.branches.includes(b)}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        branches: e.target.checked
                          ? [...draft.branches, b]
                          : draft.branches.filter((s) => s !== b),
                      })
                    }
                  />
                  {t(b)}
                </label>
              ))}
            </fieldset>
            {draft.questions.map((q, index) => (
              <section key={q.id} className="question-card">
                <div className="ops-actions">
                  <strong>
                    {t("Question")} {index + 1}
                  </strong>
                  {[-1, 1].map((dir) => (
                    <button
                      type="button"
                      className="iconbtn"
                      key={dir}
                      aria-label={t(dir < 0 ? "Move up" : "Move down")}
                      disabled={!draft.questions[index + dir]}
                      onClick={() => {
                        const qs = [...draft.questions];
                        [qs[index], qs[index + dir]] = [
                          qs[index + dir],
                          qs[index],
                        ];
                        setDraft({ ...draft, questions: qs });
                      }}
                    >
                      {dir < 0 ? (
                        <ArrowUp size={14} />
                      ) : (
                        <ArrowDown size={14} />
                      )}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="iconbtn"
                    aria-label={t("Remove question")}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        questions: draft.questions.filter((x) => x.id !== q.id),
                      })
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <label>
                  {t("Question text")}
                  <input
                    value={q.sample ? t(q.label) : q.label}
                    onChange={(e) =>
                      patch(q.id, { label: e.target.value, sample: false })
                    }
                  />
                </label>
                <label>
                  {t("Question type")}
                  <select
                    value={q.type}
                    onChange={(e) =>
                      patch(q.id, {
                        type: e.target.value as Question["type"],
                        choices: [],
                        min: undefined,
                        max: undefined,
                        fail:
                          e.target.value === "Yes / No"
                            ? "No"
                            : e.target.value === "Pass / Fail"
                              ? "Failed"
                              : "",
                      })
                    }
                  >
                    {qTypes.map((x) => (
                      <option key={x} value={x}>
                        {t(x)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={q.required}
                    onChange={(e) =>
                      patch(q.id, { required: e.target.checked })
                    }
                  />
                  {t("Required")}
                </label>
                {["Numeric input", "Temperature input"].includes(q.type) ? (
                  <div className="ops-fields">
                    {(["min", "max"] as const).map((k) => (
                      <label key={k}>
                        {t(k === "min" ? "Minimum value" : "Maximum value")}
                        <input
                          type="number"
                          step="any"
                          value={q[k] ?? ""}
                          onChange={(e) =>
                            patch(q.id, {
                              equipmentRange: false,
                              [k]:
                                e.target.value === ""
                                  ? undefined
                                  : +e.target.value,
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                ) : (
                  q.type !== "Photo evidence" && (
                    <>
                      {q.type === "Multiple choice" && (
                        <label>
                          {t("Choices, one per line")}
                          <textarea
                            value={q.choices.join("\n")}
                            onChange={(e) =>
                              patch(q.id, {
                                choices: e.target.value.split("\n"),
                              })
                            }
                          />
                        </label>
                      )}
                      <label>
                        {t("Fail when answer equals")}
                        {[
                          "Yes / No",
                          "Pass / Fail",
                          "Multiple choice",
                        ].includes(q.type) ? (
                          <select
                            value={q.fail}
                            onChange={(e) =>
                              patch(q.id, { fail: e.target.value })
                            }
                          >
                            <option value="">{t("None")}</option>
                            {(q.type === "Multiple choice"
                              ? q.choices
                              : q.type === "Yes / No"
                                ? ["Yes", "No"]
                                : ["Passed", "Failed"]
                            ).map((x, k) => (
                              <option key={k} value={x}>
                                {q.sample || q.type !== "Multiple choice"
                                  ? t(x)
                                  : x}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            value={q.fail}
                            onChange={(e) =>
                              patch(q.id, { fail: e.target.value })
                            }
                          />
                        )}
                      </label>
                    </>
                  )
                )}
              </section>
            ))}
            <button
              type="button"
              className="secondary"
              onClick={() =>
                setDraft({
                  ...draft,
                  questions: [
                    ...draft.questions,
                    question("", "Yes / No", { fail: "No" }),
                  ],
                })
              }
            >
              <Plus size={15} />
              {t("Add question")}
            </button>
            {error && (
              <p role="alert" className="inline-warning">
                {t(error)}
              </p>
            )}
            <button className="primary">{t("Save template")}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
