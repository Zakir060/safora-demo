import { createContext, useContext } from "react";
import { type Data } from "@/lib/demo";
import { type Person } from "@/lib/operations";
export type Destination = { id?: string; filter?: string };
export type OpsContextValue = {
  data: Data;
  role: "Manager" | "Employee";
  person: Person | undefined;
  branch: string;
  setBranch: (s: string) => void;
  target: Destination;
  go: (page: string, id?: string, filter?: string) => void;
  select: (id?: string) => void;
  notify: (s: string) => void;
  save: (edit: (d: Data) => void, message?: string) => Promise<boolean>;
  startInspection: (equipment: string) => void;
  openInspection: (id: string) => void;
  openAlert: (id: string) => void;
};
export const OpsContext = createContext<OpsContextValue | null>(null);
export function useOps() {
  const v = useContext(OpsContext);
  if (!v) throw Error("Missing workspace");
  return v;
}
