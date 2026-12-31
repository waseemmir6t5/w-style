"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, ShieldCheck, UserRound, X } from "lucide-react";
import { RunwayDialog } from "@/components/runway/RunwayDialog";

type UserRole = "customer" | "admin";
type DemoStatus = "Active" | "Flagged" | "Suspended";
type StatusFilter = "all" | DemoStatus;

interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  created_at: string;
}

interface UsersResponse {
  ok?: boolean;
  users?: AdminUser[];
  error?: string;
}

const DEMO_USERS: AdminUser[] = [
  { id: 11, name: "Ayaan Demo", email: "ayaan@example.com", phone: "0300-0000011", role: "customer", created_at: "2026-12-10T00:00:00.000Z" },
  { id: 12, name: "Hamza Sample", email: "hamza@example.com", phone: "0300-0000012", role: "customer", created_at: "2026-12-08T00:00:00.000Z" },
  { id: 13, name: "Bilal Preview", email: "bilal@example.com", phone: null, role: "customer", created_at: "2026-12-05T00:00:00.000Z" },
  { id: 14, name: "Demo Moderator", email: "moderator@example.com", phone: null, role: "admin", created_at: "2026-11-28T00:00:00.000Z" },
];

export function AdminUsersDirectory({
  adminUserId,
  demoMode = false,
}: {
  adminUserId: number;
  demoMode?: boolean;
}) {
  const [users, setUsers] = useState<AdminUser[]>(() => demoMode ? DEMO_USERS : []);
  const [loading, setLoading] = useState(!demoMode);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [demoStatuses, setDemoStatuses] = useState<Record<number, DemoStatus>>({});
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [roleDraft, setRoleDraft] = useState<UserRole>("customer");
  const [reason, setReason] = useState("");
  const [confirmedRoleChange, setConfirmedRoleChange] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (demoMode) return;

    const controller = new AbortController();
    async function loadUsers() {
      try {
        const response = await fetch("/api/admin/users", {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = (await response.json()) as UsersResponse;
        if (!response.ok || data.ok !== true || !Array.isArray(data.users)) {
          throw new Error(data.error || "The user directory could not be loaded.");
        }
        setUsers(data.users);
      } catch (caught) {
        if (caught instanceof Error && caught.name !== "AbortError") {
          setError(caught.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadUsers();
    return () => controller.abort();
  }, [demoMode]);

  const filteredUsers = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase();
    return users.filter((user) => {
      const status = demoStatuses[user.id] ?? "Active";
      const matchesSearch =
        !normalized ||
        user.name.toLocaleLowerCase().includes(normalized) ||
        user.email.toLocaleLowerCase().includes(normalized) ||
        String(user.id).includes(normalized);
      return matchesSearch && (statusFilter === "all" || status === statusFilter);
    });
  }, [demoStatuses, search, statusFilter, users]);

  function openUser(user: AdminUser) {
    setSelectedUser(user);
    setRoleDraft(user.role);
    setReason("");
    setConfirmedRoleChange(false);
    setNotice("");
  }

  async function saveRole() {
    if (!selectedUser || selectedUser.id === adminUserId || roleDraft === selectedUser.role) return;
    if (reason.trim().length < 3) {
      setError("Enter a short reason before changing a user's role.");
      return;
    }
    if (demoMode) {
      const updatedUser = { ...selectedUser, role: roleDraft };
      setUsers((current) => current.map((user) => user.id === updatedUser.id ? updatedUser : user));
      setSelectedUser(updatedUser);
      setNotice("Sample account role updated in this preview only.");
      setReason("");
      setConfirmedRoleChange(false);
      setError("");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: selectedUser.id, role: roleDraft }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        user?: Pick<AdminUser, "id" | "name" | "email" | "role">;
        error?: string;
      };
      if (!response.ok || data.ok !== true || !data.user) {
        throw new Error(data.error || "The role could not be updated.");
      }
      setUsers((current) => current.map((user) =>
        user.id === data.user!.id ? { ...user, ...data.user } : user
      ));
      setSelectedUser((current) => current ? { ...current, role: data.user!.role } : current);
      setNotice("Role updated by the existing admin API. Reason notes are not stored by the current system.");
      setReason("");
      setConfirmedRoleChange(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The role could not be updated.");
    } finally {
      setBusy(false);
    }
  }

  function setDemoStatus(nextStatus: DemoStatus) {
    if (!selectedUser || reason.trim().length < 3) {
      setError("Enter a short reason before changing this demo status.");
      return;
    }
    setDemoStatuses((current) => ({ ...current, [selectedUser.id]: nextStatus }));
    setNotice(`${selectedUser.name} marked ${nextStatus.toLowerCase()} in this UI preview only.`);
    setError("");
    setReason("");
  }

  return (
    <section className="space-y-5">
      <header>
        <p className="store-eyebrow">Admin / Access</p>
        <h2 className="mt-2 text-2xl font-semibold">Users directory</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          {demoMode
            ? "Fictional sample accounts. Search, filters, role changes, and status flags work locally for this preview; no real user data is loaded or changed."
            : "Account records and role changes use the existing admin endpoint. Status flags, notes, order counts, and spend summaries are not supported by the current store API and remain clearly marked as demo-only or unavailable."}
        </p>
      </header>

      {notice && <p role="status" className="border border-emerald-800/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}
      {error && <p role="alert" className="border border-red-800/20 bg-red-50 px-4 py-3 text-sm text-red-900">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px]">
        <label className="relative block">
          <span className="sr-only">Search users</span>
          <Search size={16} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email, or ID" className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] pl-9 pr-3 text-sm outline-none focus:border-[var(--ink)]" />
        </label>
        <label className="sr-only" htmlFor="user-status-filter">Filter users by demo status</label>
        <select id="user-status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)} className="min-h-11 border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm">
          <option value="all">All statuses</option>
          <option value="Active">Active (demo)</option>
          <option value="Flagged">Flagged (demo)</option>
          <option value="Suspended">Suspended (demo)</option>
        </select>
      </div>

      {loading && (
        <div className="space-y-2" aria-label="Loading users">
          {[0, 1, 2].map((item) => <div key={item} className="h-16 animate-pulse border border-[var(--line)] bg-[var(--surface)]" />)}
        </div>
      )}
      {!loading && !error && filteredUsers.length === 0 && (
        <div className="border border-[var(--line)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">No users match this search or status.</div>
      )}
      {!loading && filteredUsers.length > 0 && (
        <>
          <div className="hidden overflow-x-auto border border-[var(--line)] bg-[var(--surface-elevated)] md:block">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="border-b border-[var(--line)] bg-[var(--surface)] text-[10px] uppercase tracking-wider text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Demo status</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3">Orders / spend</th><th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {filteredUsers.map((user) => (
                  <tr key={user.id}>
                    <td className="px-4 py-3"><p className="font-semibold">{user.name}</p><p className="mt-1 text-xs text-[var(--muted)]">{user.email}</p></td>
                    <td className="px-4 py-3"><span className="border border-[var(--line)] px-2 py-1 text-[10px] font-bold uppercase">{user.role}</span></td>
                    <td className="px-4 py-3"><span className="text-xs font-semibold">{demoStatuses[user.id] ?? "Active"} <span className="font-normal text-[var(--muted)]">(demo)</span></span></td>
                    <td className="px-4 py-3 text-xs text-[var(--muted)]">{String(user.created_at).slice(0, 10)}</td>
                    <td className="px-4 py-3 text-xs text-[var(--muted)]">Not provided</td>
                    <td className="px-4 py-3 text-right"><button type="button" onClick={() => openUser(user)} className="min-h-11 border border-[var(--line)] px-3 text-xs font-semibold hover:border-[var(--ink)]">Manage</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-3 md:hidden">
            {filteredUsers.map((user) => (
              <article key={user.id} className="border border-[var(--line)] bg-[var(--surface-elevated)] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><p className="truncate text-sm font-semibold">{user.name}</p><p className="mt-1 break-all text-xs text-[var(--muted)]">{user.email}</p></div>
                  <span className="shrink-0 border border-[var(--line)] px-2 py-1 text-[10px] font-bold uppercase">{user.role}</span>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[var(--muted)]">{demoStatuses[user.id] ?? "Active"} · demo</span>
                  <button type="button" onClick={() => openUser(user)} className="min-h-11 border border-[var(--line)] px-3 text-xs font-semibold">Manage user</button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {selectedUser && (
        <RunwayDialog title={`User details: ${selectedUser.name}`} onClose={() => setSelectedUser(null)} className="w-full max-w-xl p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--surface-soft)]"><UserRound size={19} aria-hidden="true" /></span>
              <div><p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">User record</p><h3 className="mt-1 text-lg font-semibold">{selectedUser.name}</h3></div>
            </div>
            <button type="button" onClick={() => setSelectedUser(null)} aria-label="Close user details" className="flex min-h-11 min-w-11 items-center justify-center border border-[var(--line)]"><X size={16} aria-hidden="true" /></button>
          </div>
          <dl className="mt-5 grid gap-3 border-y border-[var(--line)] py-4 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-[var(--muted)]">Email</dt><dd className="mt-1 break-all font-medium">{selectedUser.email}</dd></div>
            <div><dt className="text-xs text-[var(--muted)]">Phone</dt><dd className="mt-1 font-medium">{selectedUser.phone || "Not provided"}</dd></div>
            <div><dt className="text-xs text-[var(--muted)]">Joined</dt><dd className="mt-1 font-medium">{String(selectedUser.created_at).slice(0, 10)}</dd></div>
            <div><dt className="text-xs text-[var(--muted)]">Orders & spend</dt><dd className="mt-1 font-medium">Not returned by current user API</dd></div>
          </dl>
          <label className="mt-5 block space-y-2 text-xs font-semibold">Account role
            <select value={roleDraft} onChange={(event) => setRoleDraft(event.target.value as UserRole)} disabled={selectedUser.id === adminUserId || busy} className="min-h-11 w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 text-sm disabled:opacity-60">
              <option value="customer">Customer</option><option value="admin">Admin</option>
            </select>
          </label>
          {selectedUser.id === adminUserId ? (
            <p className="mt-2 text-xs text-[var(--muted)]">Your current admin account cannot change its own role here.</p>
          ) : (
            <div className="mt-3 space-y-2">
              <label htmlFor="role-reason" className="block text-xs font-semibold">Reason note (preview only)</label>
              <textarea id="role-reason" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={240} rows={2} className="w-full border border-[var(--line)] bg-[var(--surface-elevated)] px-3 py-2 text-sm" placeholder="Required for a role change; not stored by the current API." />
              <label className="flex min-h-11 items-center gap-3 text-xs font-medium">
                <input type="checkbox" checked={confirmedRoleChange} onChange={(event) => setConfirmedRoleChange(event.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
                Confirm this role change
              </label>
              <button type="button" onClick={() => void saveRole()} disabled={busy || roleDraft === selectedUser.role || !confirmedRoleChange} className="btn-primary min-h-11 w-full disabled:opacity-50">
                <ShieldCheck size={16} aria-hidden="true" /> {busy ? "Updating role..." : demoMode ? "Save demo role" : "Save role using existing API"}
              </button>
              <div className="grid grid-cols-3 gap-2 border-t border-[var(--line)] pt-3">
                {(["Active", "Flagged", "Suspended"] as const).map((status) => (
                  <button key={status} type="button" onClick={() => setDemoStatus(status)} className={`min-h-11 border px-2 text-[10px] font-semibold ${demoStatuses[selectedUser.id] === status || (!demoStatuses[selectedUser.id] && status === "Active") ? "border-[var(--ink)] bg-[var(--surface)]" : "border-[var(--line)]"}`}>
                    {status}
                  </button>
                ))}
              </div>
              <p className="text-[10px] leading-5 text-[var(--muted)]">Status actions are session-only UI flags. The existing API supports customer/admin roles, not account suspension.</p>
            </div>
          )}
          {notice && <p role="status" className="mt-3 text-xs text-emerald-900">{notice}</p>}
          {error && <p role="alert" className="mt-3 text-xs text-red-900">{error}</p>}
          <p className="mt-4 flex items-center gap-2 text-[10px] text-[var(--muted)]"><ShieldCheck size={14} aria-hidden="true" /> {demoMode ? "All listed accounts are fictional preview data." : "User records are visible only after existing server-side admin authorization."}</p>
        </RunwayDialog>
      )}
    </section>
  );
}
