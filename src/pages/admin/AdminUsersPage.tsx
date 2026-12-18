import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Eye, Trash2, CheckCircle2, XCircle, X, Ban, UserCheck } from 'lucide-react';
import api, { extractErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { User } from '../../types';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [inspectUser, setInspectUser] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<{ users: User[] }>('/admin/users');
      setUsers(data.users);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleToggleActive = async (target: User) => {
    try {
      const { data } = await api.patch<{ user: User }>(`/admin/users/${target._id}/toggle-active`);
      setUsers((prev) => prev.map((u) => (u._id === target._id ? data.user : u)));
      toast.success(
        data.user.isActive
          ? `${data.user.name} reactivated.`
          : `${data.user.name} deactivated (login blocked).`
      );
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Unable to update user status.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/admin/users/${deleteTarget._id}`);
      setUsers((prev) => prev.filter((u) => u._id !== deleteTarget._id));
      toast.success('User account deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete user.'));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">User Management</h1>
        <p className="text-sm text-slate-600 mt-1">
          Inspect registered customer and administrator accounts, toggle login access, or remove
          accounts.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3 animate-pulse">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-12 bg-slate-100 rounded" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">No registered users yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3.5 px-5">User</th>
                  <th className="py-3.5 px-5">Role</th>
                  <th className="py-3.5 px-5">Verification</th>
                  <th className="py-3.5 px-5">Account Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((u) => {
                  const isSelf = currentUser?._id === u._id;
                  return (
                    <tr key={u._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-slate-900">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-3.5 px-5 capitalize text-slate-700">{u.role}</td>
                      <td className="py-3.5 px-5">
                        {u.isVerified ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Verified</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Unverified</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5">
                        {u.isActive ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
                            <Ban className="w-3.5 h-3.5" />
                            <span>Deactivated</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectUser(u)}
                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            aria-label={`Inspect ${u.name}`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleToggleActive(u)}
                            title={u.isActive ? 'Deactivate user' : 'Activate user'}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                          >
                            {u.isActive ? (
                              <>
                                <Ban className="w-3.5 h-3.5 text-amber-600" />
                                <span>Deactivate</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Activate</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => setDeleteTarget(u)}
                            className="p-2 rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                            aria-label={`Delete ${u.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {inspectUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-md shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">User Details</h2>
              <button
                type="button"
                onClick={() => setInspectUser(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              <div>
                <span className="text-xs text-slate-500 block">Name</span>
                <span className="font-medium text-slate-900">{inspectUser.name}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Email</span>
                <span className="text-slate-900">{inspectUser.email}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Phone</span>
                <span className="text-slate-700">{inspectUser.phone || 'Not provided'}</span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Shipping Address</span>
                <span className="text-slate-700">{inspectUser.address || 'Not provided'}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <span className="text-xs text-slate-500 block">Role</span>
                  <span className="capitalize font-medium">{inspectUser.role}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Joined</span>
                  <span className="tabular-nums">
                    {new Date(inspectUser.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-sm p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">Delete User?</h2>
            <p className="text-sm text-slate-600">
              Permanently delete <span className="font-semibold text-slate-900">{deleteTarget.name}</span>{' '}
              ({deleteTarget.email})?
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
