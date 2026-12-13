"use client";
import Link from "next/link";
import { LanguageSwitch, useLanguage } from "./Language";

import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Menu,
  X,
  FlaskConical,
  CircleCheck,
  PanelLeft,
  ChevronRight,
  ChevronDown,
  UserRound,
  UsersRound,
  Check,
  Plus,
  MapPin,
  RotateCcw,
  HardDrive,
  ClipboardCheck,
  ArrowRight,
} from "lucide-react";
import {
  type Data,
  type Inspection,
  type Alert,
  branches,
  seed,
  storageKey,
} from "@/lib/demo";
import { EmployeeActivity, EmployeeCategories } from "./Employee";
import Dashboard from "./Dashboard";
import { OpsContext, type Destination } from "./ops/context";
import { Inventory, Equipment } from "./ops/Stock";
import { People, Tasks } from "./ops/PeopleTasks";
import { Suppliers } from "./ops/Suppliers";
import InspectionForm from "./InspectionForm";
import { Templates } from "./ops/Templates";
import { IssueDetail } from "./ops/Workflow";
import { Calendar } from "./ops/Schedule";
import { Analytics, Reports } from "./ops/Insights";
import { Backup } from "./ops/Backup";
import {
  pageTitles,
  SidebarNav,
  HeaderTools,
  Notifications,
} from "./ops/Navigation";
import { readData } from "@/lib/backup";
import { reconcile } from "@/lib/operations";
import { Alerts, InspectionDetail } from "./Alerts";
import { Branches, History } from "./Records";
import { MiniTable, Modal } from "./UI";
const titles = pageTitles;
type Role = "Manager" | "Employee";
type Pop = { kind: "alert" | "record"; id: string } | { kind: "reset" } | null;
const allowed = (p: string, r: Role) =>
  r === "Manager"
    ? Boolean(titles[p]) && p !== "employee"
    : ["employee", "inspect", "history", "tasks"].includes(p);
const home = (r: Role) => (r === "Manager" ? "dashboard" : "employee");
export default function Workspace() {
  const { t } = useLanguage();

  const [target, setTarget] = useState<Destination>({}),
    [identity, setIdentity] = useState(""),
    [machine, setMachine] = useState("");
  const [data, setData] = useState<Data | null>(null),
    [loadError, setLoadError] = useState(false),
    [role, setRole] = useState<Role>("Manager"),
    [page, setPage] = useState("dashboard"),
    [pop, setPop] = useState<Pop>(null),
    [roleMenu, setRoleMenu] = useState(false),
    [sidebar, setSidebar] = useState(false),
    [branch, setBranch] = useState<string>(branches[0]),
    [toast, setToast] = useState<{ s: string } | null>(null);
  useEffect(() => {
    function load() {
      try {
        setData(readData());
        setLoadError(false);
      } catch {
        setLoadError(true);
      }
    }
    const loc = () => {
      const r =
        localStorage.getItem("safora-role") === "Employee"
          ? "Employee"
          : "Manager";
      setRole(r);
      const [p, query] = window.location.hash.slice(1).split("?");
      const params = new URLSearchParams(query);
      const id = params.get("id") || undefined;
      setTarget({ id, filter: params.get("filter") || undefined });
      setIdentity(localStorage.getItem("safora-person") || "");
      setPage(allowed(p, r) ? p : home(r));
      setPop(
        id && p === "history"
          ? { kind: "record", id }
          : id && p === "alerts" && r === "Manager"
            ? { kind: "alert", id }
            : null,
      );
      setSidebar(false);
    };
    const initial = window.setTimeout(() => {
      load();
      try {
        // The public demo entry opens the manager dashboard. Bookmarked pages
        // and refreshes keep the previously selected role.
        if (
          !window.location.hash &&
          localStorage.getItem("safora-role") === "Employee"
        )
          localStorage.setItem("safora-role", "Manager");
        loc();
      } catch {
        setLoadError(true);
      }
    }, 0);
    const sync = (e: StorageEvent) => {
      if (!e.key || e.key === storageKey) load();
      if (e.key === "safora-role") loc();
    };
    const refresh = () => {
      if (document.visibilityState === "visible") load();
    };
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("storage", sync);
    window.addEventListener("popstate", loc);
    window.addEventListener("hashchange", loc);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.clearTimeout(initial);
      window.removeEventListener("storage", sync);
      window.removeEventListener("popstate", loc);
      window.removeEventListener("hashchange", loc);
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    if (!roleMenu && !sidebar) return;
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setRoleMenu(false);
        setSidebar(false);
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [roleMenu, sidebar]);
  useEffect(() => {
    document.title = "SAFORA | " + t(titles[page]);
  }, [page, t]);
  const notify = (s: string) => setToast({ s });
  const go = (p: string, id?: string, filter?: string) => {
    setTarget({ id, filter });
    setMachine("");
    setPage(p);
    setPop(
      id && p === "history"
        ? { kind: "record", id }
        : id && p === "alerts"
          ? { kind: "alert", id }
          : null,
    );
    setSidebar(false);
    setRoleMenu(false);
    const params = new URLSearchParams();
    if (id) params.set("id", id);
    if (filter) params.set("filter", filter);
    window.history.pushState(
      null,
      "",
      "#" + p + (params.size ? "?" + params : ""),
    );
    window.scrollTo({ top: 0 });
  };
  function changeRole(r: Role, p = home(r)) {
    try {
      localStorage.setItem("safora-role", r);
    } catch {
      notify("Role preference could not be saved.");
    }
    setRole(r);
    go(p);
  }
  async function update(fn: (d: Data) => Data) {
    try {
      const save = () => {
        const next = reconcile(fn(readData()));
        localStorage.setItem(storageKey, JSON.stringify(next));
        setData(next);
      };
      if (navigator.locks) await navigator.locks.request(storageKey, save);
      else save();
      return true;
    } catch (e) {
      if (e instanceof Error && !(e instanceof DOMException)) {
        notify(e.message);
        return false;
      }
      notify(
        "Could not save changes. Check browser storage or try a smaller photo.",
      );
      return false;
    }
  }
  const openRecord = (i: Inspection) => setPop({ kind: "record", id: i.id }),
    openAlert = (a: Alert) => setPop({ kind: "alert", id: a.id });
  const branchOpen = (b: string) => {
    go("history", undefined, b);
  };
  function reset() {
    try {
      const d = seed();
      localStorage.setItem(storageKey, JSON.stringify(d));
      setData(d);
      setLoadError(false);
      setBranch(branches[0]);
      changeRole("Manager");
      notify("Demo data reset.");
    } catch {
      notify("Browser storage is unavailable.");
    }
  }
  if (!data || loadError)
    return (
      <main className="loading">
        <ShieldCheck size={35} />
        <h1>SAFORA</h1>
        <p>
          {t(
            loadError
              ? "The saved workspace could not be loaded."
              : "Opening your workspace…",
          )}
        </p>
        {loadError && (
          <button
            className="secondary"
            onClick={() => setPop({ kind: "reset" })}
          >
            {t("Reset demo data")}{" "}
          </button>
        )}
        {pop?.kind === "reset" && (
          <Modal title={t("Reset demo data?")} close={() => setPop(null)}>
            <p className="detail-description">
              {t(
                "Replace all saved workspace records and photos with fresh samples?",
              )}{" "}
            </p>
            <button className="primary" onClick={reset}>
              {t("Reset demo data")}{" "}
            </button>
          </Modal>
        )}
        {toast && <p role="status">{t(toast.s)}</p>}
      </main>
    );
  const person =
    data.ops.staff.find((p) => p.active && p.id === identity) ??
    data.ops.staff.find((p) => p.active);
  const select = (id?: string) => setTarget((prev) => ({ ...prev, id }));
  const save = async (edit: (d: Data) => void, message = "Changes saved.") => {
    const ok = await update((d) => {
      edit(d);
      return d;
    });
    if (ok && message) notify(message);
    return ok;
  };
  const detailRecord =
    pop?.kind === "record"
      ? data.inspections.find((i) => i.id === pop.id)
      : null;
  const detailAlert =
    pop?.kind === "alert" ? data.alerts.find((a) => a.id === pop.id) : null;
  return (
    <OpsContext.Provider
      value={{
        data,
        role,
        person,
        branch,
        setBranch,
        target,
        go,
        select,
        save,
        notify,
        startInspection: (id) => {
          const m = data.ops.machines.find((x) => x.id === id);
          if (m) setBranch(m.branch);
          go("inspect");
          setMachine(id);
        },
        openInspection: (id) => go("history", id),
        openAlert: (id) => go("alerts", id),
      }}
    >
      <div className="shell">
        {sidebar && (
          <button
            className="sidebar-scrim"
            aria-label={t("Close navigation")}
            onClick={() => setSidebar(false)}
          />
        )}
        <aside className={"sidebar " + (sidebar ? "expanded" : "")}>
          <div className="brand">
            <Link href="/" className="brand-home" aria-label="SAFORA">
              <span className="brand-shield">
                <ShieldCheck size={36} strokeWidth={2.3} />
              </span>
              <span>
                SAFORA<small>{t("FOOD SAFETY")}</small>
              </span>
            </Link>
            <button
              className="mobile-close"
              aria-label={t("Close navigation")}
              onClick={() => setSidebar(false)}
            >
              <X size={19} />
            </button>
          </div>
          <SidebarNav page={page} />
          <div className="sidebar-bottom">
            <div className="demo-box">
              <span className="demo-icon">
                <FlaskConical size={18} />
              </span>
              <div>
                <strong>{t("Demo workspace")}</strong>
                <small>{t("University prototype")}</small>
              </div>
            </div>
            <div className="system-state">
              <i /> {t("Local storage enabled")}{" "}
            </div>
          </div>
        </aside>
        <div className="main">
          <header className="topbar">
            <div className="crumb">
              <button
                className="mobile-menu iconbtn"
                onClick={() => setSidebar(true)}
                aria-label={t("Open navigation")}
              >
                <Menu size={20} />
              </button>
              <PanelLeft size={16} className="desktop-side-icon" />
              <span>{t("Workspace")}</span>
              <ChevronRight size={13} />
              <strong className="desktop-crumb">{t(titles[page])}</strong>
              <Link href="/" className="mobile-wordmark">
                SAFORA <small>DEMO</small>
              </Link>
            </div>
            <div className="header-actions">
              <LanguageSwitch />
              <div className="role-container">
                <button
                  className="role-btn"
                  aria-expanded={roleMenu}
                  aria-haspopup="menu"
                  onClick={() => setRoleMenu(!roleMenu)}
                >
                  <UsersRound size={15} />
                  {t(role + " View")} <ChevronDown size={13} />
                </button>
                {roleMenu && (
                  <>
                    <button
                      className="menu-scrim"
                      aria-label={t("Close role menu")}
                      onClick={() => setRoleMenu(false)}
                    />
                    <div className="role-menu" role="menu">
                      {(["Manager", "Employee"] as const).map((r) => (
                        <button
                          key={r}
                          role="menuitem"
                          onClick={() => changeRole(r)}
                        >
                          <UserRound size={15} />
                          {t(r + " View")}
                          {role === r && <Check size={14} />}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              <HeaderTools />
              <span className="avatar" title={t(role + " profile")}>
                {role === "Manager" ? "SM" : "SE"}
              </span>
            </div>
          </header>
          <main className="content" key={page + "-" + role}>
            {(role === "Employee" || page === "inspect") && (
              <div className="identity-bar">
                <UserRound size={15} />
                <label>
                  {t("Simulated employee")}
                  <select
                    aria-label={t("Simulated employee")}
                    value={person?.id || ""}
                    onChange={(e) => {
                      setIdentity(e.target.value);
                      const p = data.ops.staff.find(
                        (p) => p.id === e.target.value,
                      );
                      if (p) setBranch(p.branch);
                      try {
                        localStorage.setItem("safora-person", e.target.value);
                      } catch {
                        notify("Browser storage is unavailable.");
                      }
                    }}
                  >
                    {data.ops.staff
                      .filter((p) => p.active)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                </label>
              </div>
            )}
            {page === "inventory" && <Inventory />}
            {page === "equipment" && <Equipment />}
            {page === "employees" && <People />}
            {page === "tasks" && <Tasks />}
            {page === "suppliers" && <Suppliers />}
            {page === "deliveries" && <Suppliers deliveryPage />}
            {page === "templates" && <Templates />}
            {page === "calendar" && <Calendar />}
            {page === "analytics" && <Analytics />}
            {page === "reports" && <Reports />}
            {page === "notifications" && <Notifications />}
            {page === "dashboard" && (
              <Dashboard
                data={data}
                go={go}
                open={openRecord}
                alertOpen={openAlert}
                newInspection={() => changeRole("Employee", "inspect")}
                branchOpen={branchOpen}
              />
            )}
            {page === "employee" && (
              <>
                <div className="page-heading">
                  <h1>{t("Employee workspace")}</h1>
                  <p>
                    {t("Complete your branch’s daily food safety inspection.")}
                  </p>
                </div>
                <div className="employee-overview">
                  <section className="panel employee-start">
                    <span className="icon-tile mint">
                      <ClipboardCheck size={20} />
                    </span>
                    <h2>{t("Start a daily inspection")}</h2>
                    <label>
                      <span className="flex gap-2 items-center">
                        <MapPin size={14} />
                        {t("Branch")}{" "}
                      </span>
                      <select
                        aria-label={t("Branch")}
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                      >
                        {branches.map((b) => (
                          <option key={b} value={b}>
                            {t(b)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button className="primary" onClick={() => go("inspect")}>
                      <Plus size={15} />
                      {t("New inspection")}{" "}
                    </button>
                  </section>
                  <EmployeeActivity data={data} branch={branch} />
                </div>
                <EmployeeCategories />
                <section className="panel employee-recent">
                  <div className="panel-head">
                    <div>
                      <h2>{t("Recent branch inspections")}</h2>
                      <p>{t(branch)}</p>
                    </div>
                    <button
                      className="linkbtn"
                      onClick={() => branchOpen(branch)}
                    >
                      {t("View all")} <ArrowRight size={13} />
                    </button>
                  </div>
                  <MiniTable
                    items={data.inspections
                      .filter((i) => i.branch === branch)
                      .slice(0, 5)}
                    open={openRecord}
                  />
                </section>
              </>
            )}
            {page === "inspect" && (
              <InspectionForm key={person?.id} equipmentId={machine} />
            )}
            {page === "history" && (
              <History
                data={data}
                key={target.filter || ""}
                initialBranch={branches.find((b) => b === target.filter) || ""}
                open={openRecord}
                notify={notify}
              />
            )}
            {page === "alerts" && <Alerts data={data} open={openAlert} />}
            {page === "branches" && (
              <Branches data={data} records={branchOpen} />
            )}
            {page === "settings" && (
              <>
                <div className="page-heading">
                  <h1>{t("Settings")}</h1>
                  <p>{t("Manage your local demo workspace.")}</p>
                </div>
                <Backup />
                <section className="panel settings-panel">
                  <h2>
                    <FlaskConical size={19} /> {t("Demo workspace")}{" "}
                  </h2>
                  <p>
                    {t(
                      "SAFORA is a university food safety management prototype. Employee and manager roles are simulated. Alerts appear inside this workspace.",
                    )}{" "}
                  </p>
                  <div className="setting-detail">
                    <HardDrive size={18} />
                    <div>
                      <strong>{t("Browser storage")}</strong>
                      <small>
                        {t(
                          "Inspections, photos, and corrective actions are saved on this device.",
                        )}{" "}
                      </small>
                    </div>
                  </div>
                  <div className="setting-detail">
                    <ShieldCheck size={18} />
                    <div>
                      <strong>{t("Demonstration temperature range")}</strong>
                      <small>
                        {t(
                          "The default refrigerator range is 0–5°C. Equipment settings let you change the demonstration limits.",
                        )}{" "}
                      </small>
                    </div>
                  </div>
                  <div className="reset-section">
                    <h3>{t("Reset demo data")}</h3>
                    <p>
                      {t(
                        "Replace all saved records and photo evidence across every module with fresh sample data.",
                      )}{" "}
                    </p>
                    <button
                      className="dangerbtn"
                      onClick={() => setPop({ kind: "reset" })}
                    >
                      <RotateCcw size={15} />
                      {t("Reset demo data")}{" "}
                    </button>
                  </div>
                </section>
              </>
            )}
          </main>
        </div>
        {detailRecord && (
          <InspectionDetail
            i={detailRecord}
            alerts={data.alerts.filter((a) => a.inspection === detailRecord.id)}
            viewAlert={role === "Manager" ? openAlert : undefined}
            close={() => setPop(null)}
          />
        )}
        {detailAlert && (
          <IssueDetail
            key={detailAlert.id}
            a={detailAlert}
            close={() => setPop(null)}
          />
        )}
        {pop?.kind === "reset" && (
          <Modal title={t("Reset demo data?")} close={() => setPop(null)}>
            <p className="detail-description">
              {t(
                "This will remove your saved entries and restore the sample workspace.",
              )}{" "}
            </p>
            <div className="form-actions">
              <button className="secondary" onClick={() => setPop(null)}>
                {t("Cancel")}{" "}
              </button>
              <button className="dangerbtn" onClick={reset}>
                {t("Reset demo data")}{" "}
              </button>
            </div>
          </Modal>
        )}
        {toast && (
          <div className="toast" role="status">
            <CircleCheck size={17} />
            {t(toast.s)}
            <button
              onClick={() => setToast(null)}
              aria-label={t("Dismiss notification")}
            >
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </OpsContext.Provider>
  );
}
