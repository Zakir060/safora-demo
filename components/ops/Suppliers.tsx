import { useState } from "react";
import Image from "next/image";
import { useLanguage } from "../Language";
import { useOps } from "./context";
import { Modal, Pill } from "../UI";
import {
  Editor,
  Grid,
  Heading,
  Facts,
  Action,
  RecordLink,
  field,
  options,
  branchField,
  named,
} from "./Controls";
import { iso, today, uid, logActivity, type Delivery } from "@/lib/operations";
import { units } from "./Stock";
export function Suppliers({
  deliveryPage = false,
}: {
  deliveryPage?: boolean;
}) {
  const { data, target, select, save, go } = useOps(),
    { t, dateText, num } = useLanguage(),
    o = data.ops,
    [form, setForm] = useState("");
  const s = o.suppliers.find((s) => s.id === target.id),
    r = o.deliveries.find((r) => r.id === target.id),
    close = () => setForm("");
  return (
    <>
      <Heading
        title={deliveryPage ? "Deliveries" : "Suppliers"}
        desc="Review suppliers and record incoming batches."
        action={deliveryPage ? "Register delivery" : "Add supplier"}
        click={() => {
          select();
          setForm(deliveryPage ? "delivery" : "supplier");
        }}
        extra={
          <Action onClick={() => go(deliveryPage ? "suppliers" : "deliveries")}>
            {deliveryPage ? "Suppliers" : "Delivery history"}
          </Action>
        }
      />
      {deliveryPage ? (
        <Grid
          headers={[
            "Product",
            "Supplier",
            "Batch",
            "Quantity",
            "Date",
            "Status",
          ]}
          states={["Accepted", "Rejected"]}
          open={select}
          rows={o.deliveries.map((r) => ({
            id: r.id,
            branch: r.branch,
            states: [r.accepted ? "Accepted" : "Rejected"],
            search: r.product + " " + r.batch + " " + r.id,
            cells: [
              r.product,
              o.suppliers.find((s) => s.id === r.supplier)?.name,
              r.batch,
              num(r.quantity) + " " + t(r.unit),
              dateText(r.date + "T12:00"),
              <Pill key="p" value={r.accepted ? "Accepted" : "Rejected"} />,
            ],
          }))}
        />
      ) : (
        <Grid
          headers={[
            "Supplier",
            "Contact",
            "Categories",
            "Accepted",
            "Rejected",
          ]}
          open={select}
          rows={o.suppliers.map((s) => ({
            id: s.id,
            search: s.name + " " + s.contact + " " + s.categories,
            cells: [
              s.name,
              s.contact,
              s.categories,
              o.deliveries.filter((r) => r.supplier === s.id && r.accepted)
                .length,
              o.deliveries.filter((r) => r.supplier === s.id && !r.accepted)
                .length,
            ],
          }))}
        />
      )}
      {s && !form && (
        <Modal title={s.name} close={() => select()}>
          <Facts
            items={[
              ["Contact", s.contact],
              ["Categories", s.categories],
              ["Notes", s.notes],
            ]}
          />
          <h4>{t("Delivery history")}</h4>
          <div className="linked-records">
            {o.deliveries
              .filter((r) => r.supplier === s.id)
              .map((r) => (
                <RecordLink
                  key={r.id}
                  page="deliveries"
                  id={r.id}
                  label={
                    r.product + " · " + t(r.accepted ? "Accepted" : "Rejected")
                  }
                />
              ))}
          </div>
          <div className="ops-actions">
            <Action onClick={() => setForm("supplier")}>Edit supplier</Action>
            <Action onClick={() => setForm("delivery")}>
              Register delivery
            </Action>
          </div>
        </Modal>
      )}
      {r && !form && (
        <Modal title={r.product} close={() => select()}>
          <p className="record-id">
            {r.id} · {t(r.accepted ? "Accepted" : "Rejected")}
          </p>
          <Facts
            items={[
              ["Supplier", o.suppliers.find((s) => s.id === r.supplier)?.name],
              ["Branch", t(r.branch)],
              ["Batch", r.batch],
              ["Quantity", num(r.quantity) + " " + t(r.unit)],
              ["Delivery date", dateText(r.date + "T12:00")],
              ["Expiration date", dateText(r.expires + "T12:00")],
              [
                "Temperature (°C)",
                r.temperature === undefined ? "—" : num(r.temperature),
              ],
              ["Packaging condition", t(r.packaging)],
              ["Rejection reason", r.reason],
              [
                "Inventory",
                r.inventory && (
                  <RecordLink
                    page="inventory"
                    id={r.inventory}
                    label={r.inventory}
                  />
                ),
              ],
            ]}
          />
          {r.photo && (
            <Image
              unoptimized
              width={800}
              height={600}
              src={r.photo}
              className="detail-photo"
              alt={t("Photo evidence")}
            />
          )}
        </Modal>
      )}
      {form === "supplier" && (
        <Editor
          title={s ? "Edit supplier" : "Add supplier"}
          initial={s}
          fields={[
            field("name", "Supplier name"),
            field("contact", "Contact"),
            field("categories", "Categories"),
            field("notes", "Notes", "textarea", false),
          ]}
          close={close}
          submit={(v) =>
            save((d) => {
              const id = s?.id ?? uid("SUP"),
                entry = {
                  id,
                  name: v.name,
                  contact: v.contact,
                  categories: v.categories,
                  notes: v.notes || "",
                };
              if (s)
                Object.assign(
                  d.ops.suppliers.find((x) => x.id === id)!,
                  entry,
                );
              else d.ops.suppliers.push(entry);
              logActivity(d, "Supplier updated", "suppliers", id, "", v.name);
            })
          }
        />
      )}
      {form === "delivery" && (
        <Editor
          title="Register delivery"
          initial={{
            supplier: s?.id,
            unit: "kg",
            date: today(),
            packaging: "Intact",
            status: "Accepted",
            stock: "true",
          }}
          fields={(v) => [
            options("supplier", "Supplier", named(o.suppliers)),
            branchField(),
            field("product", "Product name"),
            field("batch", "Batch number"),
            { ...field("quantity", "Quantity", "number"), min: 0.000001 },
            options("unit", "Unit", units),
            field("date", "Delivery date", "date"),
            field("expires", "Expiration date", "date"),
            field("temperature", "Temperature (°C)", "number", false),
            options("packaging", "Packaging condition", ["Intact", "Damaged"]),
            options("status", "Delivery result", ["Accepted", "Rejected"]),
            ...(v.status === "Rejected"
              ? [field("reason", "Rejection reason", "textarea")]
              : [
                  field("stock", "Add batch to inventory", "checkbox", false),
                  options(
                    "equipment",
                    "Related equipment",
                    named(
                      o.machines.filter(
                        (m) => !m.archived && m.branch === v.branch,
                      ),
                    ),
                    false,
                  ),
                ]),
            field("photo", "Photo evidence", "photo", false),
          ]}
          close={close}
          submit={(v) =>
            save((d) => {
              const id = uid("DL"),
                accepted = v.status === "Accepted",
                r: Delivery = {
                  id,
                  accepted,
                  supplier: v.supplier,
                  product: v.product.trim(),
                  branch: v.branch,
                  batch: v.batch.trim(),
                  quantity: +v.quantity,
                  unit: v.unit,
                  date: v.date,
                  expires: v.expires,
                  temperature: v.temperature ? +v.temperature : undefined,
                  packaging: v.packaging,
                  reason: accepted ? "" : v.reason,
                  photo: v.photo || "",
                  inventory: "",
                };
              if (accepted && v.stock === "true") {
                let p = d.ops.products.find(
                  (p) =>
                    !p.deleted &&
                    p.branch === r.branch &&
                    p.supplier === r.supplier &&
                    p.batch === r.batch &&
                    p.name === r.product,
                );
                if (p && (p.unit !== r.unit || p.expires !== r.expires))
                  throw Error("Batch unit or expiration date does not match.");
                if (!p) {
                  p = {
                    id: uid("LOT"),
                    name: r.product,
                    branch: r.branch,
                    batch: r.batch,
                    supplier: r.supplier,
                    received: r.date,
                    expires: r.expires,
                    unit: r.unit,
                    quantity: 0,
                    minimum: 0,
                    category: "Other",
                    equipment: v.equipment || "",
                    location: v.equipment ? "Cold store" : "Receiving",
                    notes: "",
                    moves: [],
                  };
                  d.ops.products.unshift(p);
                }
                r.inventory = p.id;
                p.quantity += r.quantity;
                p.moves.push({
                  date: iso(),
                  delta: r.quantity,
                  reason: "Delivery received",
                });
              }
              d.ops.deliveries.unshift(r);
              logActivity(
                d,
                accepted ? "Delivery received" : "Rejected delivery",
                "deliveries",
                id,
                v.branch,
                v.product,
              );
            })
          }
        />
      )}
    </>
  );
}
