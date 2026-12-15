import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { Search } from "lucide-react";
import { toast } from "sonner";
import {
  listAdminUsers,
  promoteAdminUser,
  revokeAdminUser,
  type AdminUser,
  type AdminUserPage,
} from "../services/admin";

function errorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string") return message;
    if (Array.isArray(message)) return message.join(", ");
  }
  return error instanceof Error ? error.message : "The request failed.";
}

export function AdminUsersPage() {
  const [result, setResult] = useState<AdminUserPage | null>(null);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void listAdminUsers({ page, limit: 20, search })
      .then((response) => {
        if (active) setResult(response);
      })
      .catch((requestError: unknown) => {
        if (active) setError(errorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, search]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  async function changeRole(user: AdminUser) {
    setBusyUserId(user.id);
    setError(null);
    try {
      const updated = user.role === "READER"
        ? await promoteAdminUser(user.id)
        : await revokeAdminUser(user.id);
      setResult((current) => current && ({
        ...current,
        data: current.data.map((item) => item.id === updated.id ? updated : item),
      }));
      toast.success(user.role === "READER" ? "Author access granted." : "Author access revoked.");
    } catch (requestError: unknown) {
      const message = errorMessage(requestError);
      setError(message);
      toast.error(message);
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <section className="admin-user-management" aria-label="User role management">
      <form className="admin-user-search" onSubmit={submitSearch}>
        <Search size={16} />
        <input
          aria-label="Search users"
          placeholder="Search username or email"
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <button className="secondary-button" type="submit">Search</button>
      </form>
      {error && <p className="admin-user-error" role="alert">{error}</p>}
      {loading ? <p>Loading users…</p> : result?.data.length ? (
        <>
          <div className="admin-user-list">
            {result.data.map((user) => (
              <article className="admin-user-row" key={user.id}>
                <div className="admin-user-identity">
                  <strong>{user.profile?.displayName || user.username}</strong>
                  <span>{user.email} · @{user.username}</span>
                  <small>{user.status} · Joined {new Date(user.createdAt).toLocaleDateString()}</small>
                </div>
                <span className={`admin-user-role role-${user.role.toLowerCase()}`}>{user.role}</span>
                {user.role === "READER" || user.role === "AUTHOR" ? (
                  <button
                    className={user.role === "READER" ? "primary-button" : "secondary-button"}
                    disabled={busyUserId !== null}
                    onClick={() => void changeRole(user)}
                  >
                    {busyUserId === user.id ? "Saving…" : user.role === "READER" ? "Promote to Author" : "Revoke Author"}
                  </button>
                ) : <span className="admin-user-protected">Role managed separately</span>}
              </article>
            ))}
          </div>
          <div className="admin-user-pagination">
            <span>{result.meta.total} users · Page {result.meta.page} of {Math.max(result.meta.totalPages, 1)}</span>
            <div>
              <button className="secondary-button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>Previous</button>
              <button className="secondary-button" disabled={page >= result.meta.totalPages || loading} onClick={() => setPage((value) => value + 1)}>Next</button>
            </div>
          </div>
        </>
      ) : !loading ? <p>No users found.</p> : null}
    </section>
  );
}
