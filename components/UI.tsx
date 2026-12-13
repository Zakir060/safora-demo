import { useLanguage } from "./Language";
import { useEffect, useRef } from "react";
import { X, Inbox, ChevronRight, Check, CircleAlert } from "lucide-react";
import { type Inspection, passed, shortBranch } from "@/lib/demo";

export function Pill({ value }: { value: string }) {
  const { t } = useLanguage();

  return (
    <span className={"pill " + value.toLowerCase().replaceAll(" ", "-")}>
      <i />
      {t(value)}
    </span>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={27} />
      <p>{children}</p>
    </div>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const { t } = useLanguage();

  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    el?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el?.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={title}
    >
      <div className="modal-inside">
        <div className="flex items-center justify-between gap-4">
          <h2>{title}</h2>
          <button
            className="iconbtn"
            onClick={close}
            aria-label={t("Close dialog")}
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function MiniTable({
  items,
  open,
}: {
  items: Inspection[];
  open: (i: Inspection) => void;
}) {
  const { t, dateText, time } = useLanguage();
  return (
    <div className="table-scroll">
      <table className="mini-table">
        <thead>
          <tr>
            <th>{t("Branch / employee")}</th>
            <th>{t("Time")}</th>
            <th>{t("Result")}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id} onClick={() => open(i)}>
              <td>
                <strong>{t(shortBranch(i.branch))}</strong>
                <small>{i.employee}</small>
              </td>
              <td title={dateText(i.date)}>{time(i.date)}</td>
              <td>
                <Pill value={passed(i) ? "Passed" : "Failed"} />
              </td>
              <td>
                <button
                  className="rowbtn"
                  onClick={(e) => {
                    e.stopPropagation();
                    open(i);
                  }}
                  aria-label={t("Open {id}", { id: i.id })}
                >
                  <ChevronRight size={15} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!items.length && <Empty>{t("No inspections recorded yet.")}</Empty>}
    </div>
  );
}
export function CheckResult({ ok }: { ok: boolean }) {
  return ok ? (
    <Check size={17} className="green" />
  ) : (
    <CircleAlert size={17} className="redtext" />
  );
}
