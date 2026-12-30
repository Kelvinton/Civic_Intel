
import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "../../api/api.js";

function SuperAdminAdmins() {
    const [admins, setAdmins] = useState([]);
    const [superAdmins, setSuperAdmins] = useState([]);

    const [teamMembers, setTeamMembers] = useState([]);
    const [pendingInvites, setPendingInvites] = useState([]);
    const [teamSearch, setTeamSearch] = useState("");
    const teamRequestId = useRef(0);
    const [teamLoading, setTeamLoading] = useState(false);
    const [teamError, setTeamError] = useState("");
    const [revokingInviteId, setRevokingInviteId] = useState(null);
    const [inviteToRevoke, setInviteToRevoke] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("admin");

  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("admin");
  const [inviteError, setInviteError] = useState("");
  const [inviteResult, setInviteResult] = useState(null);
  const [inviting, setInviting] = useState(false);

  const [tokenCopied, setTokenCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingAdminId, setUpdatingAdminId] = useState(null);
  const [statusError, setStatusError] = useState("");

  const [promotingAdminId, setPromotingAdminId] = useState(null);
  const [promotionError, setPromotionError] = useState("");
  const [removingAdminId, setRemovingAdminId] = useState(null);
  const [removalError, setRemovalError] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [selectedAdmin, setSelectedAdmin] = useState(null);
  

    const loadAdministrators = useCallback(
        async (isRefresh = false) => {
            try {
                if (isRefresh) {
                    setRefreshing(true);
                } else {
                    setLoading(true);
                }

                setError("");

                const results = await Promise.allSettled([
                    apiRequest("/admins?role=admin&limit=100&offset=0"),
                    apiRequest("/admins?role=super_admin&limit=100&offset=0"),
                ]);

                const [adminResult, superAdminResult] = results;

                if (adminResult.status === "fulfilled") {
                    setAdmins(
                        Array.isArray(adminResult.value)
                            ? adminResult.value
                            : []
                    );
                } else {
                    setError(
                        adminResult.reason?.message ||
                        "Unable to load regular administrators."
                    );
                }

                if (superAdminResult.status === "fulfilled") {
                    setSuperAdmins(
                        Array.isArray(superAdminResult.value)
                            ? superAdminResult.value
                            : []
                    );
                } else {
                    setError((previous) =>
                        previous
                            ? `${previous} Super administrators could not be loaded.`
                            : superAdminResult.reason?.message ||
                            "Unable to load super administrators."
                    );
                }
            } finally {
                if (isRefresh) {
                    setRefreshing(false);
                } else {
                    setLoading(false);
                }
            }
        },
        []
    );

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            loadAdministrators();
        }, 0);

        return () => clearTimeout(timeoutId);
    }, [loadAdministrators]);

    const loadTeam = useCallback(async () => {
        const requestId = ++teamRequestId.current;

        try {
            setTeamLoading(true);
            setTeamError("");

            const response = await apiRequest(
                `/team?search=${encodeURIComponent(teamSearch.trim())}`
            );

            // Ignore results from an outdated search request.
            if (requestId !== teamRequestId.current) return;

            setTeamMembers(
                Array.isArray(response?.members) ? response.members : []
            );

            setPendingInvites(
                Array.isArray(response?.pending_invites)
                    ? response.pending_invites
                    : []
            );
        } catch (err) {
            if (requestId !== teamRequestId.current) return;

            setTeamError(err.message || "Unable to load team members.");
        } finally {
            if (requestId === teamRequestId.current) {
                setTeamLoading(false);
            }
        }
    }, [teamSearch]);

    const handleRevokeInvite = async (inviteId) => {
        try {
            setRevokingInviteId(inviteId);

            await apiRequest(`/team/invites/${inviteId}`, {
                method: "DELETE",
            });

            setInviteToRevoke(null);
            await loadTeam();
        } catch (err) {
            setTeamError(err.message || "Unable to revoke invitation.");
        } finally {
            setRevokingInviteId(null);
        }
    };

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            loadTeam();
        }, 300);

        return () => clearTimeout(timeoutId);
    }, [loadTeam]);

  const displayedAdmins =
  activeTab === "admin" ? admins : superAdmins;

  const totalAdmins = admins.length + superAdmins.length;

    const activeAdmins = admins.filter(
    (admin) => admin.is_active
    ).length;

    const inactiveAdmins = admins.filter(
    (admin) => !admin.is_active
    ).length;

  async function handleInviteAdmin() {
    if (!inviteEmail.trim()) {
        setInviteError("Please enter an email address.");
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail.trim())) {
        setInviteError("Please enter a valid email address.");
        return;
    }

    try {
        setInviting(true);
        setInviteError("");

        const response = await apiRequest("/admins/invite", {
        method: "POST",
        body: JSON.stringify({
            email: inviteEmail.trim(),
            role: inviteRole,
        }),
        });
        

        setInviteResult(response);
        setInviteEmail("");
        setInviteRole("admin");

        // Refresh team members and pending invitations
        await loadTeam();

    } catch (err) {
        setInviteError(err.message || "Unable to send administrator invitation.");
    } finally {
        setInviting(false);
    }
  }

    async function handleToggleAdminStatus(admin) {
        const nextStatus = !admin.is_active;

        try {
            setUpdatingAdminId(admin.id);
            setStatusError("");

            await apiRequest(`/admins/${admin.id}/status`, {
            method: "PATCH",
            body: JSON.stringify({
                is_active: nextStatus,
            }),
            });

            await loadAdministrators(true);
            return true;
        } catch (err) {
            setStatusError(
            err.message || "Unable to update administrator status."
            );
            return false;
        } finally {
            setUpdatingAdminId(null);
        }
    }

    async function handlePromoteAdmin(admin) {
        
        try {
            setPromotingAdminId(admin.id);
            setPromotionError("");

            await apiRequest(`/admins/${admin.id}/promote`, {
            method: "POST",
            });

            await loadAdministrators(true);
            return true;
        } catch (err) {
            setPromotionError(
            err.message || "Unable to promote administrator."
            );
            return false;
        } finally {
            setPromotingAdminId(null);
        }
    }

    async function handleRemoveAdmin(admin) {
        

        try {
            setRemovingAdminId(admin.id);
            setRemovalError("");

            await apiRequest(`/admins/${admin.id}`, {
            method: "DELETE",
            });

            await loadAdministrators(true);
            return true;
        } catch (err) {
            setRemovalError(
            err.message || "Unable to remove administrator."
            );
            return false;
        } finally {
            setRemovingAdminId(null);
        }
    }

    async function handleConfirmAction() {
        if (!confirmation) return;

        const { admin, action } = confirmation;
        let success = false;

        if (action === "promote") {
            success = await handlePromoteAdmin(admin);
        } else if (action === "remove") {
            success = await handleRemoveAdmin(admin);
        } else if (action === "status") {
            success = await handleToggleAdminStatus(admin);
        }

        if (success) {
            setConfirmation(null);
        }
    }

  return (
    <div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h1 className="text-2xl font-bold text-[#0B3C5D]">
                Admin Management
                </h1>

                <p className="mt-1 text-sm text-gray-500">
                Manage administrator accounts and platform access.
                </p>
            </div>

            <button
                type="button"
                onClick={() => {
                setShowInviteForm(true);
                setInviteResult(null);
                setInviteError("");
                setTokenCopied(false);
                }}
                className="rounded-lg bg-[#0B3C5D] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#082F49]"
            >
                + Invite Admin
            </button>
        </div>

        {showInviteForm && (
            <div className="mt-6 rounded-xl border border-gray-100 bg-white p-4 shadow-sm sm:mt-8 sm:p-6">
                <h2 className="text-lg font-semibold text-[#0B3C5D]">
                Invite Administrator
                </h2>

                {inviteError && (
                <p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
                    {inviteError}
                </p>
                )}

                
                {inviteResult && (
                    <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-5">
                        <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-700">
                                ✓
                            </span>

                            <h3 className="font-semibold text-green-800">
                                Invitation email sent successfully!
                            </h3>
                        </div>

                        <div className="mt-4 space-y-2 text-sm text-green-800">
                            <p>
                                <span className="font-medium">Recipient:</span>{" "}
                                {inviteResult.email}
                            </p>

                            <p>
                                <span className="font-medium">Assigned role:</span>{" "}
                                {inviteResult.role === "super_admin"
                                    ? "Super Administrator"
                                    : "Administrator"}
                            </p>

                            <p>
                                <span className="font-medium">Expires:</span>{" "}
                                {new Date(inviteResult.expires_at).toLocaleString("en-NG")}
                            </p>
                        </div>

                        <div className="mt-5 border-t border-green-200 pt-4">
                            <h4 className="text-sm font-semibold text-green-900">
                                Didn't receive the email?
                            </h4>

                            <p className="mt-1 text-xs leading-5 text-green-800">
                                You can use the backup invitation token below to share
                                access securely with the intended recipient.
                            </p>

                            <div className="mt-3 rounded-lg border border-green-200 bg-white p-3">
                                <p className="break-all font-mono text-sm text-gray-800">
                                    {inviteResult.invite_token}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={async () => {
                                    try {
                                        await navigator.clipboard.writeText(
                                            inviteResult.invite_token
                                        );
                                        setTokenCopied(true);
                                    } catch {
                                        setInviteError(
                                            "Unable to copy the invitation token."
                                        );
                                    }
                                }}
                                className="mt-3 rounded-lg border border-green-300 px-4 py-2 text-sm font-medium text-green-800 transition hover:bg-green-100"
                            >
                                {tokenCopied ? "Copied!" : "Copy Backup Token"}
                            </button>

                            <p className="mt-3 text-xs leading-5 text-gray-500">
                                Keep this token confidential. It is a backup
                                registration credential and should only be shared
                                with the intended recipient.
                            </p>
                        </div>
                    </div>
                )}


                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                    Email Address
                    </label>

                    <input
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#0B3C5D]"
                    />
                </div>

                <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                    Administrator Role
                    </label>

                    <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#0B3C5D]"
                    >
                    <option value="admin">Regular Administrator</option>
                    <option value="super_admin">Super Administrator</option>
                    </select>
                </div>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                    type="button"
                    onClick={() => {
                    setShowInviteForm(false);
                    setInviteEmail("");
                    setInviteRole("admin");
                    setInviteError("");
                    setInviteResult(null);
                    }}
                    className="rounded-lg border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
                >
                    Cancel
                </button>

                <button
                type="button"
                onClick={handleInviteAdmin}
                disabled={inviting}
                className="rounded-lg bg-[#0B3C5D] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#082F49] disabled:cursor-not-allowed disabled:opacity-60"
                >
                {inviting ? "Sending Invitation..." : "Send Invitation"}
                </button>
                </div>
            </div>
        )}

        {loading ? (
            <p className="mt-8 text-sm text-gray-500">
                Loading administrator accounts...
            </p>
        ) : (
            <>

                {error && (
                    <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                        {error}
                    </div>
                )}
                <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-5 lg:grid-cols-4">
                    <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
                        <p className="text-sm text-gray-500">Total Administrators</p>
                        <p className="mt-2 text-3xl font-bold text-[#0B3C5D]">
                        {totalAdmins}
                        </p>
                    </div>

                    <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
                        <p className="text-sm text-gray-500">Active Admins</p>
                        <p className="mt-2 text-3xl font-bold text-green-700">
                        {activeAdmins}
                        </p>
                    </div>

                    <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
                        <p className="text-sm text-gray-500">Inactive Admins</p>
                        <p className="mt-2 text-3xl font-bold text-gray-500">
                        {inactiveAdmins}
                        </p>
                    </div>

                    <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
                        <p className="text-sm text-gray-500">Super Admins</p>
                        <p className="mt-2 text-3xl font-bold text-[#0B3C5D]">
                        {superAdmins.length}
                        </p>
                    </div>
                </div>

                {/* Administrator tabs */}
                <div className="mt-8 flex flex-col justify-between gap-4 border-b border-gray-200 sm:flex-row sm:items-center">
                    <div className="flex max-w-full gap-6 overflow-x-auto whitespace-nowrap">
                        <button
                        type="button"
                        onClick={() => setActiveTab("admin")}
                        className={`border-b-2 px-1 pb-3 text-sm font-medium transition ${
                            activeTab === "admin"
                            ? "border-[#0B3C5D] text-[#0B3C5D]"
                            : "border-transparent text-gray-500 hover:text-gray-700"
                        }`}
                        >
                        Administrators ({admins.length})
                        </button>

                        <button
                        type="button"
                        onClick={() => setActiveTab("super_admin")}
                        className={`border-b-2 px-1 pb-3 text-sm font-medium transition ${
                            activeTab === "super_admin"
                            ? "border-[#0B3C5D] text-[#0B3C5D]"
                            : "border-transparent text-gray-500 hover:text-gray-700"
                        }`}
                        >
                        Super Administrators ({superAdmins.length})
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab("team")}
                            className={`border-b-2 px-1 pb-3 text-sm font-medium transition ${
                                activeTab === "team"
                                    ? "border-[#0B3C5D] text-[#0B3C5D]"
                                    : "border-transparent text-gray-500 hover:text-gray-700"
                            }`}
                        >
                            Team Members ({teamMembers.length})
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            activeTab === "team"
                                ? loadTeam()
                                : loadAdministrators(true)
                        }
                        disabled={loading || refreshing}
                        className="mb-3 inline-flex items-center justify-center gap-2 self-start rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-600 shadow-sm transition hover:border-[#0B3C5D] hover:bg-gray-50 hover:text-[#0B3C5D] disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
                    >
                        <span aria-hidden="true">↻</span>
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>
                </div>

                {statusError && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {statusError}
                </div>
                )}

                {promotionError && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {promotionError}
                </div>
                )}

                {removalError && (
                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {removalError}
                </div>
                )}

                {inviteToRevoke && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                        <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
                            <h2 className="text-lg font-semibold text-gray-900">
                                Revoke Invitation
                            </h2>

                            <p className="mt-2 text-sm text-gray-600">
                                Are you sure you want to revoke the invitation sent to{" "}
                                <strong>{inviteToRevoke.email}</strong>? This invitation will
                                no longer be usable.
                            </p>

                            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setInviteToRevoke(null)}
                                    disabled={revokingInviteId === inviteToRevoke.id}
                                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleRevokeInvite(inviteToRevoke.id)}
                                    disabled={revokingInviteId === inviteToRevoke.id}
                                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {revokingInviteId === inviteToRevoke.id
                                        ? "Revoking..."
                                        : "Revoke Invitation"}
                                </button>
                            </div>
                        </div>
                    </div>
                )}


                {/* Administrator table */}
                {activeTab !== "team" && (
                    <div className="mt-6 overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
                        <div className="max-w-full overflow-x-auto overscroll-x-contain">
                            <table className="w-full min-w-187.5 text-left">
                            <thead className="bg-gray-50">
                                <tr>
                                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                    Administrator
                                </th>
                                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                    Email
                                </th>
                                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                    Status
                                </th>
                                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                    Date Added
                                </th>
                                <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider text-gray-500">
                                    Actions
                                </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {displayedAdmins.length === 0 ? (
                                <tr>
                                    <td
                                    colSpan="5"
                                    className="px-6 py-10 text-center text-sm text-gray-500"
                                    >
                                    No administrator accounts found.
                                    </td>
                                </tr>
                                ) : (
                                displayedAdmins.map((admin) => (
                                    <tr key={admin.id} className="hover:bg-gray-50/70">
                                    <td className="px-6 py-4">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedAdmin(admin)}
                                            className="text-left text-sm font-medium text-[#0B3C5D] transition hover:underline"
                                        >
                                            {`${admin.first_name || ""} ${admin.last_name || ""}`.trim() || "Unnamed"}
                                        </button>
                                    </td>

                                    <td className="px-6 py-4 text-sm text-gray-600">
                                        {admin.email}
                                    </td>

                                    <td className="px-6 py-4">
                                        <span
                                        className={`rounded-full px-3 py-1 text-xs font-medium ${
                                            admin.is_active
                                            ? "bg-green-50 text-green-700"
                                            : "bg-gray-100 text-gray-600"
                                        }`}
                                        >
                                        {admin.is_active ? "Active" : "Inactive"}
                                        </span>
                                    </td>

                                    <td className="px-6 py-4 text-sm text-gray-500">
                                        {admin.created_at
                                        ? new Date(admin.created_at).toLocaleDateString("en-NG", {
                                            day: "numeric",
                                            month: "short",
                                            year: "numeric",
                                            })
                                        : "—"}
                                    </td>

                                    <td className="whitespace-nowrap px-6 py-4">
                                    {activeTab === "admin" ? (
                                        <div className="flex min-w-40 flex-col items-start gap-2 sm:flex-row sm:items-center">
                                        <button
                                            type="button"
                                            onClick={() =>
                                            setConfirmation({ admin, action: "status" })
                                            }
                                            disabled={
                                            updatingAdminId === admin.id ||
                                            promotingAdminId === admin.id
                                            }
                                            className={`rounded-lg px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                            admin.is_active
                                                ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                                                : "bg-green-50 text-green-700 hover:bg-green-100"
                                            }`}
                                        >
                                            {updatingAdminId === admin.id
                                            ? "Updating..."
                                            : admin.is_active
                                                ? "Deactivate"
                                                : "Reactivate"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                            setConfirmation({ admin, action: "promote" })
                                            }
                                            disabled={
                                            promotingAdminId === admin.id ||
                                            updatingAdminId === admin.id
                                            }
                                            className="rounded-lg bg-[#0B3C5D] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#082F49] disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {promotingAdminId === admin.id
                                            ? "Promoting..."
                                            : "Promote"}
                                        </button>

                                        <button
                                        type="button"
                                        onClick={() =>
                                        setConfirmation({ admin, action: "remove" })
                                        }
                                        disabled={
                                            removingAdminId === admin.id ||
                                            promotingAdminId === admin.id ||
                                            updatingAdminId === admin.id
                                        }
                                        className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                        {removingAdminId === admin.id ? "Removing..." : "Remove"}
                                        </button>
                                        </div>
                                    ) : (
                                        <span className="text-sm text-gray-400">—</span>
                                    )}
                                    </td>
                                    </tr>
                                ))
                                )}
                            </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === "team" && (
                    <div className="mt-6 space-y-6">

                        {/* Team Members */}
                        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
                            <div className="flex flex-col gap-4 border-b border-gray-100 p-6 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <h2 className="text-lg font-semibold text-[#0B3C5D]">
                                        Team Members
                                    </h2>
                                    <p className="mt-1 text-sm text-gray-500">
                                        View administrator roles, account status and recent activity.
                                    </p>
                                </div>

                                <input
                                    type="search"
                                    value={teamSearch}
                                    onChange={(e) => setTeamSearch(e.target.value)}
                                    placeholder="Search name or email..."
                                    className="w-full rounded-lg border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-[#0B3C5D] sm:max-w-xs"
                                />
                            </div>

                            {teamError && (
                                <p className="m-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                    {teamError}
                                </p>
                            )}

                            {teamLoading ? (
                                <p className="p-8 text-center text-sm text-gray-500">
                                    Loading team members...
                                </p>
                            ) : (
                                <div className="max-w-full overflow-x-auto overscroll-x-contain">
                                    <table className="w-full min-w-187.5 text-left">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                    Team Member
                                                </th>
                                                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                    Role
                                                </th>
                                                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                    Status
                                                </th>
                                                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                    Last Active
                                                </th>
                                                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                    Date Joined
                                                </th>
                                                
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-gray-100">
                                            {teamMembers.length === 0 ? (
                                                <tr>
                                                    <td colSpan="5" className="px-6 py-10 text-center text-sm text-gray-500">
                                                        No team members found.
                                                    </td>
                                                </tr>
                                            ) : (
                                                teamMembers.map((member) => (
                                                    <tr key={member.id} className="hover:bg-gray-50/70">
                                                        <td className="px-6 py-4">
                                                            <p className="text-sm font-medium text-gray-800">
                                                                {member.name || "Unnamed"}
                                                            </p>
                                                            <p className="mt-1 text-xs text-gray-500">
                                                                {member.email}
                                                            </p>
                                                        </td>

                                                        <td className="px-6 py-4 text-sm text-gray-600">
                                                            {member.role === "super_admin"
                                                                ? "Super Admin"
                                                                : "Administrator"}
                                                        </td>

                                                        <td className="px-6 py-4">
                                                            <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                                member.status === "active"
                                                                    ? "bg-green-50 text-green-700"
                                                                    : "bg-gray-100 text-gray-600"
                                                            }`}>
                                                                {member.status || "Unknown"}
                                                            </span>
                                                        </td>

                                                        <td className="px-6 py-4 text-sm text-gray-500">
                                                            {member.last_active_at
                                                                ? new Date(member.last_active_at).toLocaleDateString("en-NG", {
                                                                    day: "numeric",
                                                                    month: "short",
                                                                    year: "numeric",
                                                                })
                                                                : "Never"}
                                                        </td>

                                                        <td className="px-6 py-4 text-sm text-gray-500">
                                                            {member.joined_at
                                                                ? new Date(member.joined_at).toLocaleDateString("en-NG", {
                                                                    day: "numeric",
                                                                    month: "short",
                                                                    year: "numeric",
                                                                })
                                                                : "—"}
                                                        </td>

                                                        
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {/* Pending Invitations */}
                        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
                            <div className="border-b border-gray-100 p-6">
                                <div className="flex flex-col items-start justify-between gap-3 min-[420px]:flex-row min-[420px]:items-center">
                                    <div>
                                        <h2 className="text-lg font-semibold text-[#0B3C5D]">
                                            Pending Invitations
                                        </h2>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Invitations awaiting acceptance by new team members.
                                        </p>
                                    </div>

                                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                                        {pendingInvites.length} Pending
                                    </span>
                                </div>
                            </div>

                            <div className="max-w-full overflow-x-auto overscroll-x-contain">
                                <table className="w-full min-w-162.5 text-left">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Email Address
                                            </th>
                                            <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Invited Role
                                            </th>
                                            <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Invited By
                                            </th>
                                            <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Expires
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Action
                                            </th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-gray-100">
                                        {pendingInvites.length === 0 ? (
                                            <tr>
                                                <td colSpan="5" className="px-6 py-10 text-center text-sm text-gray-500">
                                                    No pending invitations.
                                                </td>
                                            </tr>
                                        ) : (
                                            pendingInvites.map((invite) => (
                                                <tr key={invite.id} className="hover:bg-gray-50/70">
                                                    <td className="px-6 py-4 text-sm font-medium text-gray-800">
                                                        {invite.email}
                                                    </td>

                                                    <td className="px-6 py-4 text-sm text-gray-600">
                                                        {invite.role === "super_admin"
                                                            ? "Super Admin"
                                                            : "Administrator"}
                                                    </td>

                                                    <td className="px-6 py-4 text-sm text-gray-600">
                                                        {invite.invited_by || "—"}
                                                    </td>

                                                    <td className="px-6 py-4 text-sm text-gray-500">
                                                        {invite.expires_at
                                                            ? new Date(invite.expires_at).toLocaleDateString("en-NG", {
                                                                day: "numeric",
                                                                month: "short",
                                                                year: "numeric",
                                                            })
                                                            : "—"}
                                                    </td>

                                                    <td className="whitespace-nowrap px-6 py-4 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => setInviteToRevoke(invite)}
                                                            className="text-sm font-medium text-red-600 transition hover:text-red-800"
                                                        >
                                                            Revoke
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
            </>
        )}

        {selectedAdmin && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
                <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-[#0B3C5D]">
                            Administrator Details
                        </h2>

                        <button
                            type="button"
                            onClick={() => setSelectedAdmin(null)}
                            className="text-xl text-gray-400 transition hover:text-gray-700"
                            aria-label="Close details"
                        >
                            &times;
                        </button>
                    </div>

                    <div className="mt-6 space-y-4">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                Full Name
                            </p>
                            <p className="mt-1 text-sm font-medium text-gray-800">
                                {`${selectedAdmin.first_name || ""} ${selectedAdmin.last_name || ""}`.trim() || "Not provided"}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                Email Address
                            </p>
                            <p className="mt-1 break-all text-sm text-gray-700">
                                {selectedAdmin.email || "Not provided"}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                Phone Number
                            </p>
                            <p className="mt-1 text-sm text-gray-700">
                                {selectedAdmin.phone_number || "Not provided"}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                Account Role
                            </p>
                            <p className="mt-1 text-sm text-gray-700">
                                {selectedAdmin.role === "super_admin"
                                    ? "Super Administrator"
                                    : "Administrator"}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                Account Status
                            </p>
                            <span
                                className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-medium ${
                                    selectedAdmin.is_active
                                        ? "bg-green-50 text-green-700"
                                        : "bg-gray-100 text-gray-600"
                                }`}
                            >
                                {selectedAdmin.is_active ? "Active" : "Inactive"}
                            </span>
                        </div>

                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                Date Added
                            </p>
                            <p className="mt-1 text-sm text-gray-700">
                                {selectedAdmin.created_at
                                    ? new Date(selectedAdmin.created_at).toLocaleDateString(
                                        "en-NG",
                                        {
                                            day: "numeric",
                                            month: "long",
                                            year: "numeric",
                                        }
                                    )
                                    : "Not available"}
                            </p>
                        </div>
                    </div>

                    <div className="mt-7 flex justify-end">
                        <button
                            type="button"
                            onClick={() => setSelectedAdmin(null)}
                            className="rounded-lg bg-[#0B3C5D] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#082F49]"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        )}

        {confirmation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
            <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-xl sm:p-6">
            <h2 className="text-lg font-semibold text-[#0B3C5D]">
                {removingAdminId === confirmation.admin.id
                ? "Removing..."
                : promotingAdminId === confirmation.admin.id
                    ? "Promoting..."
                    : updatingAdminId === confirmation.admin.id
                    ? "Updating..."
                    : confirmation.action === "remove"
                        ? "Remove Admin"
                        : confirmation.action === "promote"
                        ? "Promote Admin"
                        : confirmation.admin.is_active
                            ? "Deactivate"
                            : "Reactivate"}
            </h2>

            <p className="mt-3 text-sm leading-6 text-gray-600">
                {confirmation.action === "remove"
                ? `You are about to permanently remove ${confirmation.admin.first_name} ${confirmation.admin.last_name} (${confirmation.admin.email}). This action cannot be undone.`
                : confirmation.action === "promote"
                    ? `Are you sure you want to promote ${confirmation.admin.first_name} ${confirmation.admin.last_name} to Super Admin?`
                    : confirmation.admin.is_active
                    ? `Are you sure you want to deactivate ${confirmation.admin.first_name} ${confirmation.admin.last_name}? They will lose access to their account.`
                    : `Are you sure you want to reactivate ${confirmation.admin.first_name} ${confirmation.admin.last_name}?`}
            </p>

            {(confirmation.action === "promote" && promotionError) ||
            (confirmation.action === "remove" && removalError) ||
            (confirmation.action === "status" && statusError) ? (
            <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {confirmation.action === "promote"
                ? promotionError
                : confirmation.action === "remove"
                    ? removalError
                    : statusError}
            </p>
            ) : null}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                type="button"
                onClick={() => setConfirmation(null)}
                disabled={
                    removingAdminId === confirmation.admin.id ||
                    promotingAdminId === confirmation.admin.id ||
                    updatingAdminId === confirmation.admin.id
                }
                className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                Cancel
                </button>

                <button
                type="button"
                onClick={handleConfirmAction}
                disabled={
                (confirmation.action === "promote" &&
                    promotingAdminId === confirmation.admin.id) ||
                (confirmation.action === "remove" &&
                    removingAdminId === confirmation.admin.id) ||
                (confirmation.action === "status" &&
                    updatingAdminId === confirmation.admin.id)
                }
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60 text-white transition ${
                    confirmation.action === "remove"
                    ? "bg-red-600 hover:bg-red-700"
                    : confirmation.action === "status" &&
                        confirmation.admin.is_active
                        ? "bg-amber-500 hover:bg-amber-600"
                        : confirmation.action === "status"
                        ? "bg-green-600 hover:bg-green-700"
                        : "bg-[#0B3C5D] hover:bg-[#082F49]"
                }`}
                >
                {confirmation.action === "remove"
                    ? "Remove Admin"
                    : confirmation.action === "promote"
                    ? "Promote Admin"
                    : confirmation.admin.is_active
                        ? "Deactivate"
                        : "Reactivate"}
                </button>
            </div>
            </div>
        </div>

        
)}
    </div>

    
    
  );
}

export default SuperAdminAdmins;
