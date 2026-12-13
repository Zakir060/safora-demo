import { useRef, useState } from "react";
import { useOps } from "./context";
import { useLanguage } from "../Language";
import { Action, Confirm } from "./Controls";
import { fileDownload, today } from "@/lib/operations";
import { validateBackup } from "@/lib/backup";
import { type Data } from "@/lib/demo";
export function Backup() {
  const { data, save, notify } = useOps(),
    { t } = useLanguage(),
    [pending, setPending] = useState<Data | null>(null),
    [days, setDays] = useState(String(data.ops.warningDays)),
    file = useRef<HTMLInputElement>(null);
  return (
    <section className="panel settings-panel backup-panel">
      <h2>{t("Workspace backup")}</h2>
      <p>
        {t(
          "Export all records and photo evidence together, or restore a validated workspace file.",
        )}
      </p>
      <div className="ops-actions">
        <Action
          onClick={() => {
            fileDownload(
              "safora-workspace-" + today() + ".json",
              JSON.stringify(data, null, 2),
              "application/json",
            );
            notify("Backup exported.");
          }}
        >
          Export JSON
        </Action>
        <Action onClick={() => file.current?.click()}>Import JSON</Action>
        <input
          type="file"
          ref={file}
          hidden
          accept=".json,application/json"
          aria-label={t("Import backup file")}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              if (f.size > 10 * 1024 * 1024) throw Error();
              setPending(validateBackup(JSON.parse(await f.text())));
            } catch {
              notify("Invalid or unsupported workspace backup.");
            }
          }}
        />
      </div>
      {pending && (
        <Confirm
          title="Replace this workspace with the backup?"
          close={() => setPending(null)}
          confirm={() =>
            save(
              (d) =>
                Object.assign(d, {
                  version: pending.version,
                  inspections: pending.inspections,
                  alerts: pending.alerts,
                  ops: pending.ops,
                }),
              "Backup restored.",
            )
          }
        />
      )}
      <form
        className="ops-tools"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!days || !Number.isInteger(+days) || +days < 0 || +days > 30) {
            notify("Choose 0 to 30 days.");
            return;
          }
          await save((d) => {
            d.ops.warningDays = +days;
          });
        }}
      >
        <label>
          {t("Expiration warning period (days)")}
          <input
            type="number"
            min={0}
            max={30}
            required
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
        </label>
        <button className="secondary">{t("Save changes")}</button>
      </form>
    </section>
  );
}
