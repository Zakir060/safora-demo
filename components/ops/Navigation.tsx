import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  ClipboardCheck,
  ListChecks,
  ClipboardList,
  TriangleAlert,
  Boxes,
  Thermometer,
  Truck,
  CalendarDays,
  SquareCheckBig,
  Building2,
  Users,
  FileBarChart,
  Settings2,
  UserRound,
  Bell,
  Search,
  ChevronDown,
} from "lucide-react";
import { useOps } from "./context";
import { useLanguage } from "../Language";
import { Modal, Empty } from "../UI";
import {
  alertInfo,
  stockStates,
  machineAttention,
  overdue,
  type Entry,
} from "@/lib/operations";
const groups = [
  {
    name: "Overview",
    items: [
      ["dashboard", "Dashboard", LayoutDashboard],
      ["analytics", "Analytics", ChartNoAxesCombined],
    ],
  },
  {
    name: "Food safety",
    items: [
      ["inspect", "Daily inspection", ClipboardCheck],
      ["templates", "Checklist builder", ListChecks],
      ["history", "Inspection history", ClipboardList],
      ["alerts", "Alerts", TriangleAlert],
    ],
  },
  {
    name: "Operations",
    items: [
      ["inventory", "Inventory", Boxes],
      ["equipment", "Equipment", Thermometer],
      ["suppliers", "Suppliers", Truck],
      ["calendar", "Calendar", CalendarDays],
      ["tasks", "Tasks", SquareCheckBig],
    ],
  },
  {
    name: "Management",
    items: [
      ["branches", "Branches", Building2],
      ["employees", "Employees", Users],
      ["reports", "Reports", FileBarChart],
      ["settings", "Settings", Settings2],
    ],
  },
] as const;
export const pageTitles: Record<string, string> = Object.fromEntries(
  groups.flatMap((g) => g.items.map(([p, label]) => [p, label])),
);
Object.assign(pageTitles, {
  employee: "Employee workspace",
  deliveries: "Deliveries",
  notifications: "Notifications",
});
export function SidebarNav({ page }: { page: string }) {
  const { data, role, go } = useOps(),
    { t } = useLanguage(),
    [hidden, setHidden] = useState<string[]>([]);
  const sections =
    role === "Manager"
      ? groups
      : [
          {
            name: "Workspace",
            items: [
              ["employee", "Employee workspace", UserRound],
              ["inspect", "Daily inspection", ClipboardCheck],
              ["history", "Inspection history", ClipboardList],
              ["tasks", "Tasks", SquareCheckBig],
            ] as const,
          },
        ];
  return (
    <nav aria-label={t("Main navigation")} className="grouped-nav">
      {sections.map((g) => (
        <section key={g.name}>
          <button
            className="nav-group-toggle"
            aria-expanded={!hidden.includes(g.name)}
            onClick={() =>
              setHidden((arr) =>
                arr.includes(g.name)
                  ? arr.filter((x) => x !== g.name)
                  : [...arr, g.name],
              )
            }
          >
            {t(g.name)}
            <ChevronDown size={12} />
          </button>
          {!hidden.includes(g.name) &&
            g.items.map(([p, label, Icon]) => (
              <button
                key={p}
                className={
                  "nav-item " +
                  (page === p || (p === "suppliers" && page === "deliveries")
                    ? "active"
                    : "")
                }
                onClick={() => go(p)}
              >
                <Icon size={15} />
                {t(label)}
                {p === "alerts" && (
                  <b className="nav-count">
                    {data.alerts.filter((a) => !a.resolvedAt).length}
                  </b>
                )}
              </button>
            ))}
        </section>
      ))}
    </nav>
  );
}
export function HeaderTools() {
  const { data, role, go, person } = useOps(),
    { t, alertTitle } = useLanguage(),
    [open, setOpen] = useState(false),
    [q, setQ] = useState("");
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((x) => !x);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  const o = data.ops,
    unread = o.notifications.filter((n) => !o.read.includes(n.key)).length;
  const results = [
    {
      page: "history",
      title: "Inspections",
      items: data.inspections.map((i) => ({
        id: i.id,
        label: i.id + " · " + i.employee + " · " + t(i.branch),
      })),
    },
    {
      page: "tasks",
      title: "Tasks",
      items: o.tasks
        .filter((k) => role === "Manager" || k.assignee === person?.id)
        .map((k) => ({ id: k.id, label: k.title })),
    },
    ...(role === "Manager"
      ? [
          {
            page: "employees",
            title: "Employees",
            items: o.staff.map((p) => ({ id: p.id, label: p.name })),
          },
          {
            page: "inventory",
            title: "Inventory",
            items: o.products
              .filter((p) => !p.deleted)
              .map((p) => ({ id: p.id, label: p.name + " · " + p.batch })),
          },
          {
            page: "equipment",
            title: "Equipment",
            items: o.machines.map((m) => ({ id: m.id, label: m.name })),
          },
          {
            page: "suppliers",
            title: "Suppliers",
            items: o.suppliers.map((s) => ({ id: s.id, label: s.name })),
          },
          {
            page: "alerts",
            title: "Alerts",
            items: data.alerts.map((a) => ({
              id: a.id,
              label:
                alertTitle(a) + " · " + (a.caption || a.inspection || a.ref),
            })),
          },
        ]
      : []),
  ]
    .map((g) => ({
      ...g,
      items: g.items
        .filter((x) =>
          (x.id + " " + x.label)
            .toLocaleLowerCase()
            .includes(q.trim().toLocaleLowerCase()),
        )
        .slice(0, 8),
    }))
    .filter((g) => g.items.length);
  return (
    <>
      <button
        className="search-trigger"
        title={t("Global search") + " (⌘K / Ctrl+K)"}
        aria-label={t("Global search")}
        onClick={() => setOpen(true)}
      >
        <Search size={17} />
        <kbd>⌘ K</kbd>
      </button>
      {role === "Manager" && (
        <button
          className="bell"
          aria-label={t("Notifications")}
          onClick={() => go("notifications")}
        >
          <Bell size={19} />
          {unread > 0 && <span>{unread}</span>}
        </button>
      )}
      {open && (
        <Modal title={t("Global search")} close={() => setOpen(false)}>
          <label className="search">
            <Search size={15} />
            <input
              autoFocus
              aria-label={t("Search records")}
              placeholder={t("Search records")}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          {q.trim() ? (
            results.length ? (
              results.map((g) => (
                <section key={g.page} className="search-results">
                  <h4>{t(g.title)}</h4>
                  {g.items.map((x) => (
                    <button
                      key={x.id}
                      onClick={() => {
                        setOpen(false);
                        setQ("");
                        go(g.page, x.id);
                      }}
                    >
                      {x.label}
                      <small>{x.id}</small>
                    </button>
                  ))}
                </section>
              ))
            ) : (
              <Empty>{t("No matching records.")}</Empty>
            )
          ) : (
            <p className="detail-description">
              {t("Search by record ID, employee, product, or task.")}
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
export function Notifications() {
  const { data, save, go } = useOps(),
    { t, dateText, time } = useLanguage(),
    [filter, setFilter] = useState("All"),
    [type, setType] = useState("");
  const o = data.ops;
  const open = async (n: Entry) => {
    if (
      await save((d) => {
        if (!d.ops.read.includes(n.key)) d.ops.read.push(n.key);
      }, "")
    )
      go(n.page, n.id);
  };
  return (
    <>
      <div className="page-heading heading-action">
        <div>
          <h1>{t("Notifications")}</h1>
          <p>
            {t(
              "In-app updates from food safety checks and restaurant operations.",
            )}
          </p>
        </div>
        <button
          className="secondary"
          onClick={() =>
            save((d) => {
              d.ops.read = d.ops.notifications.map((n) => n.key);
            })
          }
        >
          {t("Mark all as read")}
        </button>
      </div>
      <section className="panel">
        <div className="ops-tools">
          <select
            aria-label={t("Read status")}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {["All", "Unread", "Read"].map((s) => (
              <option key={s} value={s}>
                {t(s)}
              </option>
            ))}
          </select>
          <select
            aria-label={t("Notification type")}
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">{t("All categories")}</option>
            {Array.from(new Set(o.notifications.map((n) => n.label))).map(
              (s) => (
                <option key={s} value={s}>
                  {t(s)}
                </option>
              ),
            )}
          </select>
        </div>
        {o.notifications
          .filter(
            (n) =>
              (!type || n.label === type) &&
              (filter === "All" ||
                (filter === "Read") === o.read.includes(n.key)),
          )
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((n) => (
            <div className="notification-row" key={n.key}>
              <button onClick={() => open(n)}>
                <strong>{t(n.label)}</strong> · {n.detail}
                <small>
                  {t(
                    n.page === "alerts" &&
                      data.alerts.find((a) => a.id === n.id)?.kind !==
                        "maintenance"
                      ? "Safety alert"
                      : "Operations",
                  )}{" "}
                  · {t(n.branch)} · {dateText(n.date)} {time(n.date)}
                </small>
              </button>
              {!o.read.includes(n.key) && (
                <button
                  className="linkbtn"
                  onClick={() =>
                    save((d) => {
                      if (!d.ops.read.includes(n.key)) d.ops.read.push(n.key);
                    }, "")
                  }
                >
                  {t("Mark as read")}
                </button>
              )}
            </div>
          ))}
        {!o.notifications.some(
          (n) =>
            (!type || n.label === type) &&
            (filter === "All" ||
              (filter === "Read") === o.read.includes(n.key)),
        ) && <Empty>{t("No matching records.")}</Empty>}
      </section>
    </>
  );
}
export function OperationsSummary({ stats = false }: { stats?: boolean }) {
  const { data, go } = useOps(),
    { t, dateText, alertTitle } = useLanguage(),
    o = data.ops,
    products = o.products.filter((p) => !p.deleted);
  const cards = [
    {
      label: "Active employees",
      value: o.staff.filter((x) => x.active).length,
      page: "employees",
      filter: "Active",
      icon: Users,
    },
    {
      label: "Inventory items",
      value: products.length,
      page: "inventory",
      filter: "",
      icon: Boxes,
    },
    {
      label: "Expiring soon",
      value: products.filter((p) =>
        stockStates(p, o.warningDays).includes("Expiring soon"),
      ).length,
      page: "inventory",
      filter: "Expiring soon",
      icon: CalendarDays,
    },
    {
      label: "Pending tasks",
      value: o.tasks.filter((k) => k.stage !== "Completed").length,
      page: "tasks",
      filter: "Pending tasks",
      icon: SquareCheckBig,
    },
    {
      label: "Equipment requiring attention",
      value: o.machines.filter(machineAttention).length,
      page: "equipment",
      filter: "Needs Attention",
      icon: Thermometer,
    },
  ];
  const attention = [
    ...data.alerts
      .filter(
        (a) =>
          !a.resolvedAt &&
          (a.severity.toLowerCase() === "critical" ||
            a.source === "inventory" ||
            a.kind === "maintenance"),
      )
      .map((a) => ({
        id: a.id,
        page: "alerts",
        label: alertTitle(a),
        detail: a.caption || a.inspection,
        branch: alertInfo(data, a).branch,
      })),
    ...o.tasks.filter(overdue).map((k) => ({
      id: k.id,
      page: "tasks",
      label: t("Overdue task"),
      detail: k.title,
      branch: k.branch,
    })),
  ];
  const loggedInspections = new Set(
    o.activity
      .filter((x) => x.page === "history" && x.label === "Inspection submitted")
      .map((x) => x.id),
  );
  const logs = [
    ...o.activity,
    ...data.inspections
      .filter((i) => !loggedInspections.has(i.id))
      .map((i) => ({
        page: "history",
        id: i.id,
        date: i.date,
        label: "Inspection submitted",
        detail: i.employee,
        branch: i.branch,
      })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);
  if (stats)
    return (
      <>
        <div className="section-line">
          <h2>{t("Restaurant operations")}</h2>
        </div>
        <div className="ops-metrics">
          {cards.map((c) => (
            <button
              className="panel"
              onClick={() => go(c.page, undefined, c.filter)}
              key={c.page + c.label}
            >
              <c.icon size={18} />
              <b>{c.value}</b>
              <small>{t(c.label)}</small>
            </button>
          ))}
        </div>
      </>
    );
  return (
    <>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>{t("Requires attention")}</h2>
          </div>
          <div className="summary-list">
            {attention.map((x) => (
              <button key={x.id} onClick={() => go(x.page, x.id)}>
                <strong>{x.label}</strong>
                <small>
                  {x.detail} · {t(x.branch)}
                </small>
              </button>
            ))}
            {!attention.length && <Empty>{t("No matching records.")}</Empty>}
          </div>
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2>{t("Recent activity")}</h2>
          </div>
          <div className="summary-list">
            {logs.map((x, k) => (
              <button key={k} onClick={() => go(x.page, x.id)}>
                <strong>{t(x.label)}</strong>
                <small>
                  {x.detail} · {dateText(x.date)}
                </small>
              </button>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
