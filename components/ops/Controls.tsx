import { useState } from "react";
import Image from "next/image";
import {
  Search,
  ChevronRight,
  Plus,
  ArrowRight,
  ImagePlus,
} from "lucide-react";
import { branches } from "@/lib/demo";
import { Empty, Modal } from "../UI";
import { useLanguage } from "../Language";
import { useOps } from "./context";
export type Choice = { value: string; label: string; literal?: boolean };
export type Field = {
  key: string;
  label: string;
  type?:
    "text" | "number" | "date" | "select" | "textarea" | "photo" | "checkbox";
  options?: (string | Choice)[];
  required?: boolean;
  min?: number;
  max?: number;
  show?: (v: Values) => boolean;
};
export type Values = Record<string, string>;
export const field = (
  key: string,
  label: string,
  type: Field["type"] = "text",
  required = true,
): Field => ({ key, label, type, required });
export const options = (
  key: string,
  label: string,
  choices: (string | Choice)[],
  required = true,
): Field => ({ key, label, type: "select", options: choices, required });
export const branchField = () => options("branch", "Branch", [...branches]);
export const named = (items: { id: string; name: string }[]) =>
  items.map((i) => ({ value: i.id, label: i.name, literal: true }));
export function PhotoField({
  value,
  change,
  onBusy,
  label,
}: {
  value: string;
  change: (v: string) => void;
  onBusy?: (busy: boolean) => void;
  label: string;
}) {
  const { t } = useLanguage(),
    { notify } = useOps();
  const [busy, setBusy] = useState(false);
  return (
    <div className="ops-photo">
      {value && (
        <Image
          src={value}
          width={110}
          height={80}
          unoptimized
          alt={t("Photo evidence")}
        />
      )}
      <label>
        <span>
          <ImagePlus size={15} />
          {t(label)}
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            if (
              file.size > 5 * 1024 * 1024 ||
              !["image/jpeg", "image/png", "image/webp"].includes(file.type)
            ) {
              notify("Choose a JPG, PNG or WebP image under 5 MB.");
              return;
            }
            setBusy(true);
            onBusy?.(true);
            const url = URL.createObjectURL(file);
            try {
              const img = new window.Image();
              img.src = url;
              await img.decode();
              const scale = Math.min(1, 800 / Math.max(img.width, img.height)),
                c = document.createElement("canvas");
              c.width = Math.max(1, Math.round(img.width * scale));
              c.height = Math.max(1, Math.round(img.height * scale));
              const ctx = c.getContext("2d");
              if (!ctx) throw Error();
              ctx.fillStyle = "white";
              ctx.fillRect(0, 0, c.width, c.height);
              ctx.drawImage(img, 0, 0, c.width, c.height);
              change(c.toDataURL("image/jpeg", 0.68));
            } catch {
              notify("This image could not be saved. Try a smaller photo.");
            } finally {
              URL.revokeObjectURL(url);
              setBusy(false);
              onBusy?.(false);
            }
          }}
        />
      </label>
      {value && (
        <button className="linkbtn" type="button" onClick={() => change("")}>
          {t("Remove photo")}
        </button>
      )}
    </div>
  );
}
export function Editor({
  title,
  fields,
  initial = {},
  submit,
  close,
  button = "Save changes",
  children,
}: {
  title: string;
  fields: Field[] | ((v: Values) => Field[]);
  initial?: Record<string, unknown>;
  submit: (v: Values) => Promise<boolean> | boolean;
  close: () => void;
  button?: string;
  children?: React.ReactNode;
}) {
  const { t } = useLanguage();
  const [v, set] = useState<Values>(() =>
      Object.fromEntries(
        Object.entries(initial).map(([k, x]) => [
          k,
          x == null ? "" : String(x),
        ]),
      ),
    ),
    [uploads, setUploads] = useState(0),
    [error, err] = useState(""),
    [busy, setBusy] = useState(false);
  const list = (typeof fields === "function" ? fields(v) : fields).filter(
    (f) => !f.show || f.show(v),
  );
  const change = (k: string, x: string) => set((old) => ({ ...old, [k]: x }));
  return (
    <Modal title={t(title)} close={close}>
      <form
        className="ops-form"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || uploads > 0) return;
          for (const f of list) {
            const s = (v[f.key] ?? "").trim();
            if (f.required && !s) {
              err(t("Required field") + " · " + t(f.label));
              return;
            }
            if (
              s &&
              f.type === "number" &&
              (!Number.isFinite(Number(s)) ||
                (f.min !== undefined && +s < f.min) ||
                (f.max !== undefined && +s > f.max))
            ) {
              err(t("Invalid value") + " · " + t(f.label));
              return;
            }
            if (s && f.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(s)) {
              err(t("Invalid value") + " · " + t(f.label));
              return;
            }
            if (
              s &&
              f.type === "select" &&
              !f.options?.some(
                (o) => (typeof o === "string" ? o : o.value) === s,
              )
            ) {
              err(t("Choose an available option") + " · " + t(f.label));
              return;
            }
          }
          err("");
          setBusy(true);
          try {
            if (await submit(v)) close();
            else err(t("Could not save this record."));
          } catch (e) {
            err(t(e instanceof Error ? e.message : "Invalid value"));
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="ops-fields">
          {list.map((f) =>
            f.type === "photo" ? (
              <PhotoField
                key={f.key}
                onBusy={(busy) => setUploads((n) => n + (busy ? 1 : -1))}
                label={f.label}
                value={v[f.key] || ""}
                change={(s) => change(f.key, s)}
              />
            ) : (
              <label
                key={f.key}
                className={f.type === "textarea" ? "full" : ""}
              >
                {t(f.label)}
                {f.required && <span className="req"> *</span>}
                {f.type === "select" ? (
                  <select
                    aria-label={t(f.label)}
                    value={v[f.key] || ""}
                    onChange={(e) => change(f.key, e.target.value)}
                  >
                    <option value="">
                      {t(f.required ? "Select…" : "None")}
                    </option>
                    {f.options?.map((o) => {
                      const x =
                        typeof o === "string"
                          ? { value: o, label: o, literal: false }
                          : o;
                      return (
                        <option value={x.value} key={x.value}>
                          {x.literal ? x.label : t(x.label)}
                        </option>
                      );
                    })}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={v[f.key] || ""}
                    onChange={(e) => change(f.key, e.target.value)}
                  />
                ) : f.type === "checkbox" ? (
                  <input
                    type="checkbox"
                    checked={v[f.key] === "true"}
                    onChange={(e) => change(f.key, String(e.target.checked))}
                  />
                ) : (
                  <input
                    aria-label={t(f.label)}
                    type={f.type || "text"}
                    step="any"
                    min={f.min}
                    max={f.max}
                    maxLength={200}
                    value={v[f.key] || ""}
                    onChange={(e) => change(f.key, e.target.value)}
                  />
                )}
              </label>
            ),
          )}
        </div>
        {children}
        {error && (
          <p role="alert" className="inline-warning">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="secondary" onClick={close}>
            {t("Cancel")}
          </button>
          <button className="primary" disabled={busy || uploads > 0}>
            {t(button)}
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function Heading({
  title,
  desc,
  action,
  click,
  extra,
}: {
  title: string;
  desc: string;
  action?: string;
  click?: () => void;
  extra?: React.ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <div className="page-heading heading-action">
      <div>
        <h1>{t(title)}</h1>
        <p>{t(desc)}</p>
      </div>
      <div className="ops-actions">
        {extra}
        {action && (
          <button className="primary" onClick={click}>
            <Plus size={15} />
            {t(action)}
          </button>
        )}
      </div>
    </div>
  );
}
export function Facts({ items }: { items: [string, React.ReactNode][] }) {
  const { t } = useLanguage();
  return (
    <dl className="ops-facts">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{t(k)}</dt>
          <dd>{v || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Action({
  children,
  onClick,
  danger = false,
}: {
  children: string;
  onClick: () => void;
  danger?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <button
      className={danger ? "dangerbtn" : "secondary compact"}
      onClick={onClick}
    >
      {t(children)}
    </button>
  );
}
export function Confirm({
  title,
  close,
  confirm,
}: {
  title: string;
  close: () => void;
  confirm: () => Promise<boolean>;
}) {
  const { t } = useLanguage();
  return (
    <Modal title={t(title)} close={close}>
      <p className="detail-description">
        {t("Confirm this change to the local workspace.")}
      </p>
      <div className="form-actions">
        <button className="secondary" onClick={close}>
          {t("Cancel")}
        </button>
        <button
          className="dangerbtn"
          onClick={async () => {
            if (await confirm()) close();
          }}
        >
          {t("Confirm")}
        </button>
      </div>
    </Modal>
  );
}
export type GridRow = {
  id: string;
  cells: React.ReactNode[];
  search: string;
  branch?: string;
  states?: string[];
};
export function Grid({
  headers,
  rows,
  open,
  states = [],
  extra,
  initial = "",
}: {
  headers: string[];
  rows: GridRow[];
  open?: (id: string) => void;
  states?: string[];
  extra?: React.ReactNode;
  initial?: string;
}) {
  const { t, locale } = useLanguage();
  const [q, setQ] = useState(""),
    [branch, setB] = useState(""),
    [status, setS] = useState(initial),
    [page, setP] = useState(1);
  const matches = rows.filter(
    (r) =>
      (!branch || r.branch === branch) &&
      (!status || r.states?.includes(status)) &&
      r.search
        .toLocaleLowerCase(locale)
        .includes(q.trim().toLocaleLowerCase(locale)),
  );
  const max = Math.max(1, Math.ceil(matches.length / 12)),
    p = Math.min(max, page);
  return (
    <section className="panel ops-grid">
      <div className="ops-tools">
        <label className="search">
          <Search size={15} />
          <input
            aria-label={t("Search records")}
            placeholder={t("Search records")}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setP(1);
            }}
          />
        </label>
        {rows.some((r) => r.branch) && (
          <select
            aria-label={t("Branch filter")}
            value={branch}
            onChange={(e) => {
              setB(e.target.value);
              setP(1);
            }}
          >
            <option value="">{t("All branches")}</option>
            {branches.map((b) => (
              <option key={b} value={b}>
                {t(b)}
              </option>
            ))}
          </select>
        )}
        {states.length > 0 && (
          <select
            aria-label={t("Status filter")}
            value={status}
            onChange={(e) => {
              setS(e.target.value);
              setP(1);
            }}
          >
            <option value="">{t("All statuses")}</option>
            {states.map((s) => (
              <option value={s} key={s}>
                {t(s)}
              </option>
            ))}
          </select>
        )}
        {extra}
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              {headers.map((h) => (
                <th key={h}>{t(h)}</th>
              ))}
              {open && <th />}
            </tr>
          </thead>
          <tbody>
            {matches.slice((p - 1) * 12, p * 12).map((r) => (
              <tr key={r.id} onClick={() => open?.(r.id)}>
                {r.cells.map((c, k) => (
                  <td key={k}>{c}</td>
                ))}
                {open && (
                  <td>
                    <button
                      className="rowbtn"
                      aria-label={t("View record") + " " + r.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        open(r.id);
                      }}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!matches.length && <Empty>{t("No matching records.")}</Empty>}
      <div className="pagination">
        <small>
          {matches.length} {t("records")}
        </small>
        <div>
          <button
            className="secondary compact"
            disabled={p === 1}
            onClick={() => setP(p - 1)}
          >
            {t("Previous")}
          </button>
          <small>
            {p} / {max}
          </small>
          <button
            className="secondary compact"
            disabled={p === max}
            onClick={() => setP(p + 1)}
          >
            {t("Next")}
          </button>
        </div>
      </div>
    </section>
  );
}
export function RecordLink({
  page,
  id,
  label,
}: {
  page: string;
  id: string;
  label: string;
}) {
  const { go } = useOps();
  return (
    <button className="linkbtn" onClick={() => go(page, id)}>
      {label}
      <ArrowRight size={12} />
    </button>
  );
}
