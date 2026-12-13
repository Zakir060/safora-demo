import { useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { useOps } from "./context";
import { useLanguage } from "../Language";
import { Modal, Pill } from "../UI";
import {
  Editor,
  Heading,
  Facts,
  Action,
  Grid,
  Confirm,
  field,
  options,
  branchField,
  named,
  RecordLink,
  type Values,
} from "./Controls";
import {
  stockStates,
  uid,
  iso,
  today,
  logActivity,
  machineTypes,
  cold,
  machineAttention,
  readingFailed,
  type Machine,
  type Product,
} from "@/lib/operations";
export const productCategories = [
  "Meat and fish",
  "Dairy",
  "Produce",
  "Dry goods",
  "Other",
];
export const units = ["kg", "L", "units", "boxes"];
const states = [
  "Fresh",
  "Expiring soon",
  "Expired",
  "Low stock",
  "Out of stock",
];
export function Inventory() {
  const { data, target, select, save } = useOps(),
    { t, num, dateText } = useLanguage(),
    o = data.ops;
  const [form, setForm] = useState(""),
    [category, setCategory] = useState("");
  const p = o.products.find((p) => p.id === target.id);
  const list = o.products.filter(
    (p) => !p.deleted && (!category || p.category === category),
  );
  const close = () => setForm("");
  return (
    <>
      <Heading
        title="Inventory"
        desc="Track batches, stock movements, and expiration dates by branch."
        action="Add product"
        click={() => {
          select();
          setForm("add");
        }}
      />
      <Grid
        key={target.filter}
        initial={target.filter}
        headers={[
          "Product",
          "Batch",
          "Branch",
          "Quantity",
          "Expiration date",
          "Status",
        ]}
        states={states}
        open={select}
        extra={
          <select
            aria-label={t("Category")}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">{t("All categories")}</option>
            {productCategories.map((x) => (
              <option key={x} value={x}>
                {t(x)}
              </option>
            ))}
          </select>
        }
        rows={list.map((p) => ({
          id: p.id,
          branch: p.branch,
          search: [p.name, p.id, p.batch, t(p.category), t(p.branch)].join(" "),
          states: stockStates(p, o.warningDays),
          cells: [
            <strong key="n">{p.name}</strong>,
            p.batch,
            t(p.branch),
            num(p.quantity) + " " + t(p.unit),
            dateText(p.expires + "T12:00"),
            <div className="status-pair" key="s">
              {stockStates(p, o.warningDays).map((s) => (
                <Pill value={s} key={s} />
              ))}
            </div>,
          ],
        }))}
      />
      {p && !form && (
        <Modal title={p.name} close={() => select()}>
          <p className="record-id">
            {p.id} · {p.batch}
          </p>
          <Facts
            items={[
              ["Category", t(p.category)],
              ["Branch", t(p.branch)],
              ["Quantity", num(p.quantity) + " " + t(p.unit)],
              ["Minimum stock", num(p.minimum)],
              ["Supplier", o.suppliers.find((s) => s.id === p.supplier)?.name],
              ["Storage location", p.location],
              [
                "Equipment",
                p.equipment && (
                  <RecordLink
                    page="equipment"
                    id={p.equipment}
                    label={
                      o.machines.find((m) => m.id === p.equipment)?.name ||
                      p.equipment
                    }
                  />
                ),
              ],
              ["Received date", dateText(p.received + "T12:00")],
              ["Expiration date", dateText(p.expires + "T12:00")],
              ["Notes", p.notes],
            ]}
          />
          <h4>{t("Stock movements")}</h4>
          <ul className="event-log">
            {p.moves
              .slice()
              .reverse()
              .map((m, k) => (
                <li key={k}>
                  <b>
                    {m.delta > 0 ? "+" : ""}
                    {num(m.delta)} {t(p.unit)}
                  </b>{" "}
                  ·{" "}
                  {m.reason === "Opening balance" ||
                  m.reason === "Stock correction" ||
                  m.reason === "Delivery received"
                    ? t(m.reason)
                    : m.reason}
                  <small>{dateText(m.date)}</small>
                </li>
              ))}
          </ul>
          {p.deleted ? (
            <Pill value="Deleted" />
          ) : (
            <div className="ops-actions">
              <Action onClick={() => setForm("adjust")}>Adjust quantity</Action>
              <Action onClick={() => setForm("edit")}>Edit product</Action>
              <Action danger onClick={() => setForm("delete")}>
                Delete product
              </Action>
            </div>
          )}
        </Modal>
      )}
      {(form === "edit" || form === "add") && (
        <Editor
          title={p ? "Edit product" : "Add product"}
          initial={
            p ?? {
              branch: data.ops.staff[0]?.branch,
              category: "Produce",
              unit: "kg",
              quantity: 1,
              minimum: 0,
              received: today(),
            }
          }
          fields={(v) => [
            field("name", "Product name"),
            options("category", "Category", productCategories),
            branchField(),
            field("batch", "Batch number"),
            { ...field("quantity", "Quantity", "number"), min: 0 },
            options("unit", "Unit", units),
            options("supplier", "Supplier", named(o.suppliers)),
            field("location", "Storage location"),
            options(
              "equipment",
              "Equipment",
              named(
                o.machines.filter((m) => m.branch === v.branch && !m.archived),
              ),
              false,
            ),
            field("received", "Received date", "date"),
            field("expires", "Expiration date", "date"),
            { ...field("minimum", "Minimum stock", "number"), min: 0 },
            field("notes", "Notes", "textarea", false),
          ]}
          close={close}
          submit={async (v) => {
            if (v.expires < v.received)
              throw Error("Expiration must follow receipt.");
            const id = p?.id ?? uid("LOT");
            return save((d) => {
              const old = d.ops.products.find((x) => x.id === id);
              const item: Product = {
                id,
                name: v.name.trim(),
                category: v.category,
                branch: v.branch,
                batch: v.batch,
                quantity: +v.quantity,
                unit: v.unit,
                supplier: v.supplier,
                location: v.location,
                equipment: v.equipment || "",
                received: v.received,
                expires: v.expires,
                minimum: +v.minimum,
                notes: v.notes || "",
                moves: old?.moves || [],
              };
              const delta = item.quantity - (old?.quantity || 0);
              if (delta)
                item.moves.push({
                  date: iso(),
                  delta,
                  reason: old ? "Stock correction" : "Opening balance",
                });
              if (old) Object.assign(old, item);
              else d.ops.products.unshift(item);
              logActivity(
                d,
                "Inventory updated",
                "inventory",
                id,
                v.branch,
                item.name,
              );
            });
          }}
        />
      )}
      {p && form === "adjust" && (
        <Editor
          title="Adjust quantity"
          fields={[
            field("delta", "Quantity change", "number"),
            field("reason", "Reason"),
          ]}
          close={close}
          submit={(v) =>
            save((d) => {
              const product = d.ops.products.find((x) => x.id === p.id)!;
              if (!+v.delta || product.quantity + Number(v.delta) < 0)
                throw Error("Invalid stock adjustment.");
              product.quantity += Number(v.delta);
              product.moves.push({
                date: iso(),
                delta: +v.delta,
                reason: v.reason,
              });
              logActivity(
                d,
                "Stock adjusted",
                "inventory",
                p.id,
                p.branch,
                p.name,
              );
            })
          }
        />
      )}
      {p && form === "delete" && (
        <Confirm
          title="Delete product?"
          close={close}
          confirm={async () => {
            const ok = await save((d) => {
              d.ops.products.find((x) => x.id === p.id)!.deleted = true;
              logActivity(
                d,
                "Product deleted",
                "inventory",
                p.id,
                p.branch,
                p.name,
              );
            });
            if (ok) select();
            return ok;
          }}
        />
      )}
    </>
  );
}
export function TemperaturePlot({
  readings,
}: {
  readings: Machine["readings"];
}) {
  const { t, dateText, time, num } = useLanguage();
  return readings.length ? (
    <div className="temperature-chart">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={readings
            .slice()
            .reverse()
            .map((r) => ({
              date: dateText(r.date) + " " + time(r.date),
              value: r.value,
            }))}
          margin={{ left: -24, right: 12, top: 8, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 9 }} minTickGap={48} />
          <YAxis
            domain={["auto", "auto"]}
            tick={{ fontSize: 10 }}
            tickFormatter={num}
          />
          <Tooltip />
          <Line
            type="monotone"
            dataKey="value"
            name={t("Temperature (°C)")}
            stroke="var(--chart-pass)"
            strokeWidth={2}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  ) : (
    <p className="record-id">{t("No readings recorded.")}</p>
  );
}
export function Equipment() {
  const { data, target, select, save, startInspection, go } = useOps(),
    { t, num, dateText } = useLanguage(),
    o = data.ops,
    [form, setForm] = useState("");
  const m = o.machines.find((m) => m.id === target.id),
    close = () => setForm("");
  const status = (m: Machine) =>
    m.archived
      ? "Archived"
      : machineAttention(m)
        ? "Needs Attention"
        : "Operational";
  return (
    <>
      <Heading
        title="Equipment"
        desc="Review manual readings, service dates, and linked inventory."
        action="Add equipment"
        click={() => {
          select();
          setForm("add");
        }}
      />
      <Grid
        key={target.filter}
        initial={target.filter}
        headers={[
          "Equipment",
          "Type",
          "Branch",
          "Latest reading",
          "Next maintenance",
          "Status",
        ]}
        states={["Operational", "Needs Attention", "Archived"]}
        open={select}
        rows={o.machines.map((m) => ({
          id: m.id,
          branch: m.branch,
          states: [status(m)],
          search: m.name + " " + m.id + " " + t(m.type),
          cells: [
            m.name,
            t(m.type),
            t(m.branch),
            m.readings.length ? num(m.readings[0].value) + " °C" : "—",
            dateText(m.nextMaintenance + "T12:00"),
            <Pill key="s" value={status(m)} />,
          ],
        }))}
      />
      {m && !form && (
        <Modal title={m.name} close={() => select()}>
          <p className="record-id">
            {m.id} · {t(m.type)}
          </p>
          <Facts
            items={[
              ["Branch", t(m.branch)],
              ["Status", t(m.archived ? "Archived" : m.status)],
              [
                "Configured range",
                cold(m) ? num(m.min) + " – " + num(m.max) + " °C" : "—",
              ],
              [
                "Last inspection",
                m.lastInspection && dateText(m.lastInspection + "T12:00"),
              ],
              ["Last maintenance", dateText(m.lastMaintenance + "T12:00")],
              ["Next maintenance", dateText(m.nextMaintenance + "T12:00")],
              ["Notes", m.notes],
            ]}
          />
          {cold(m) && (
            <>
              <h4>{t("Temperature history")}</h4>
              <TemperaturePlot readings={m.readings} />
            </>
          )}
          <h4>
            {t(
              readingFailed(m)
                ? "Potentially affected inventory"
                : "Stored inventory",
            )}
          </h4>
          {readingFailed(m) && (
            <p className="detail-description">
              {t("Assess these batches before deciding on a disposition.")}
            </p>
          )}
          <div className="linked-records">
            {o.products
              .filter((p) => !p.deleted && p.equipment === m.id)
              .map((p) => (
                <RecordLink
                  key={p.id}
                  page="inventory"
                  id={p.id}
                  label={p.name + " · " + p.batch}
                />
              ))}
          </div>
          <h4>{t("Maintenance history")}</h4>
          {m.maintenance.map((h, k) => (
            <p key={k}>
              {dateText(h.date + "T12:00")} ·{" "}
              {h.notes || t("Maintenance recorded")}
            </p>
          ))}
          <h4>{t("Inspection history")}</h4>
          <div className="linked-records">
            {data.inspections
              .filter((i) => i.equipment === m.id)
              .map((i) => (
                <button
                  key={i.id}
                  className="linkbtn"
                  onClick={() => go("history", i.id)}
                >
                  {i.id}
                </button>
              ))}
          </div>
          {!m.archived && (
            <div className="ops-actions">
              <Action onClick={() => startInspection(m.id)}>
                New inspection
              </Action>
              {cold(m) && (
                <Action onClick={() => setForm("reading")}>
                  Record temperature
                </Action>
              )}
              <Action onClick={() => setForm("service")}>
                Record maintenance
              </Action>
              <Action onClick={() => setForm("edit")}>Edit equipment</Action>
              <Action danger onClick={() => setForm("archive")}>
                Archive
              </Action>
            </div>
          )}
        </Modal>
      )}
      {(form === "add" || form === "edit") && (
        <Editor
          title={m ? "Edit equipment" : "Add equipment"}
          close={close}
          initial={
            m ?? {
              type: "Refrigerator",
              status: "Operational",
              branch: o.staff[0]?.branch,
              min: 0,
              max: 5,
              lastMaintenance: today(),
              nextMaintenance: today(),
            }
          }
          fields={(v) => [
            field("name", "Equipment name"),
            options("type", "Type", machineTypes),
            branchField(),
            options("status", "Status", ["Operational", "Out of service"]),
            ...(["Refrigerator", "Freezer"].includes(v.type)
              ? [
                  field("min", "Minimum °C", "number"),
                  field("max", "Maximum °C", "number"),
                ]
              : []),
            field("lastInspection", "Last inspection", "date", false),
            field("lastMaintenance", "Last maintenance", "date"),
            field("nextMaintenance", "Next maintenance", "date"),
            field("notes", "Notes", "textarea", false),
          ]}
          submit={(v) => {
            if (+v.min > +v.max || v.nextMaintenance < v.lastMaintenance)
              throw Error("Check the configured range and dates.");
            return save((d) => {
              const id = m?.id ?? uid("EQ");
              const values = {
                id,
                name: v.name,
                type: v.type,
                branch: v.branch,
                status: v.status,
                min: +v.min || 0,
                max: +v.max || 0,
                lastInspection: v.lastInspection || "",
                lastMaintenance: v.lastMaintenance,
                nextMaintenance: v.nextMaintenance,
                notes: v.notes || "",
              };
              if (m) {
                if (
                  m.branch !== v.branch &&
                  d.ops.products.some((p) => !p.deleted && p.equipment === id)
                )
                  throw Error("Move linked stock before changing branch.");
                Object.assign(
                  d.ops.machines.find((x) => x.id === id)!,
                  values,
                );
              } else
                d.ops.machines.push({
                  ...values,
                  archived: false,
                  readings: [],
                  maintenance: [],
                });
              logActivity(
                d,
                "Equipment updated",
                "equipment",
                id,
                v.branch,
                v.name,
              );
            });
          }}
        />
      )}
      {m && form === "reading" && (
        <Editor
          title="Record temperature"
          fields={[field("value", "Temperature (°C)", "number")]}
          close={close}
          submit={(v) =>
            save((d) => {
              d.ops.machines
                .find((x) => x.id === m.id)!
                .readings.unshift({
                  value: +v.value,
                  date: iso(),
                  by: "Manager",
                });
              logActivity(
                d,
                "Temperature recorded",
                "equipment",
                m.id,
                m.branch,
                m.name,
              );
            })
          }
        />
      )}
      {m && form === "service" && (
        <Editor
          title="Record maintenance"
          initial={{ date: today() }}
          fields={[
            field("date", "Date", "date"),
            field("next", "Next maintenance", "date"),
            field("notes", "Service notes", "textarea"),
          ]}
          close={close}
          submit={(v: Values) => {
            if (v.next <= v.date)
              throw Error("Next service must follow maintenance.");
            return save((d) => {
              const item = d.ops.machines.find((x) => x.id === m.id)!;
              item.maintenance.unshift({ date: v.date, notes: v.notes });
              item.lastMaintenance = v.date;
              item.nextMaintenance = v.next;
              logActivity(
                d,
                "Maintenance recorded",
                "equipment",
                m.id,
                m.branch,
                m.name,
              );
            });
          }}
        />
      )}
      {m && form === "archive" && (
        <Confirm
          title="Archive equipment?"
          close={close}
          confirm={() =>
            save((d) => {
              d.ops.machines.find((x) => x.id === m.id)!.archived = true;
              logActivity(
                d,
                "Equipment archived",
                "equipment",
                m.id,
                m.branch,
                m.name,
              );
            })
          }
        />
      )}
    </>
  );
}
