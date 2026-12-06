import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AdminInactivityGuard } from "./AdminInactivityGuard";

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const GOLD = '#D4AF37';

// --- Role / permission helpers ---------------------------------------
// "Professional" admin rights: a flat admin role is split into capabilities.
// Role -> capability map. Extend here as new roles are introduced.
const ROLE_PERMISSIONS = {
  super_admin: ['view', 'approve', 'reject', 'delete', 'export', 'close_cycle'],
  admin: ['view', 'approve', 'reject', 'delete', 'export', 'close_cycle'],
  reviewer: ['view', 'approve', 'reject'],
  viewer: ['view'],
};

function getPermissions(role) {
  return ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.viewer;
}

function can(role, capability) {
  return getPermissions(role).includes(capability);
}

// --- Simple CSV export with an Angaza Awards letterhead ---
function exportNominationsToCSV(nominations) {
  const headers = ['Nominee Name', 'Category', 'Submitted By', 'Email', 'Status', 'Submitted On'];
  const rows = nominations.map((n) => [
    n.nomineeName,
    n.category,
    n.submitterName,
    n.submitterEmail,
    n.status,
    new Date(n.createdAt).toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' }),
  ]);

  const letterhead = [
    ['ANGAZA AWARDS'],
    ['Official Nominations Export'],
    [`Generated: ${new Date().toLocaleString('en-KE')}`],
    [`Total Records: ${nominations.length}`],
    [],
  ];

  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csvLines = [
    ...letterhead.map((row) => row.map(escape).join(',')),
    headers.map(escape).join(','),
    ...rows.map((row) => row.map(escape).join(',')),
  ];

  const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `angaza-awards-nominations-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// --- Professional PDF export of final voting results, organized by
// category with Winner / Runner-up / Third Place podium styling.
function exportResultsToPDF(tally) {
  const generatedAt = new Date().toLocaleString('en-KE', {
    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const medalLabel = (rank) => (rank === 0 ? 'WINNER' : rank === 1 ? 'RUNNER-UP' : rank === 2 ? 'THIRD PLACE' : `${rank + 1}TH`);
  const medalColor = (rank) => (rank === 0 ? '#D4AF37' : rank === 1 ? '#C0C0C0' : rank === 2 ? '#B08D57' : '#6B7280');

  const categoriesHtml = tally.map((cat) => {
    const sorted = [...cat.nominees].sort((a, b) => b.votes - a.votes);
    const rowsHtml = sorted.map((n, i) => {
      const pct = cat.totalVotes > 0 ? ((n.votes / cat.totalVotes) * 100).toFixed(2) : '0.00';
      return `
        <div class="result-row ${i === 0 ? 'winner-row' : ''}">
          <div class="rank-badge" style="background:${medalColor(i)}">${i + 1}</div>
          <div class="result-main">
            <div class="result-name">${n.nomineeName}</div>
            <div class="result-label" style="color:${medalColor(i)}">${medalLabel(i)}</div>
          </div>
          <div class="result-stats">
            <div class="result-pct">${pct}%</div>
            <div class="result-votes">${n.votes} vote${n.votes === 1 ? '' : 's'}</div>
          </div>
        </div>`;
    }).join('');

    return `
      <div class="category-block">
        <div class="category-header">
          <h2>${cat.category}</h2>
          <span class="category-total">${cat.totalVotes} total vote${cat.totalVotes === 1 ? '' : 's'}</span>
        </div>
        ${rowsHtml}
      </div>`;
  }).join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Angaza Awards — Official Voting Results</title>
      <style>
        @page { margin: 1.4cm; }
        * { box-sizing: border-box; }
        body { font-family: 'Georgia', 'Times New Roman', serif; color: #111; margin: 0; padding: 0 0.5cm; }
        .letterhead { text-align: center; border-bottom: 3px solid #D4AF37; padding-bottom: 16px; margin-bottom: 28px; }
        .letterhead .brand { font-size: 28px; font-weight: 900; letter-spacing: 2px; text-transform: uppercase; color: #111; font-family: Georgia, serif; }
        .letterhead .brand span { color: #D4AF37; }
        .letterhead .subtitle { font-size: 12px; letter-spacing: 3px; text-transform: uppercase; color: #666; margin-top: 4px; font-family: Arial, sans-serif; }
        .meta-bar { display: flex; justify-content: space-between; font-size: 10px; color: #777; font-family: 'Courier New', monospace; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 24px; }
        .category-block { margin-bottom: 30px; page-break-inside: avoid; }
        .category-header { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1.5px solid #222; padding-bottom: 6px; margin-bottom: 10px; }
        .category-header h2 { font-size: 17px; text-transform: uppercase; letter-spacing: 1px; margin: 0; font-family: Georgia, serif; }
        .category-total { font-size: 10px; color: #888; font-family: 'Courier New', monospace; text-transform: uppercase; }
        .result-row { display: flex; align-items: center; gap: 14px; padding: 9px 6px; border-bottom: 1px solid #eee; }
        .winner-row { background: #FDF8EC; border-radius: 4px; border-bottom: 1px solid #F0E2BC; }
        .rank-badge { width: 24px; height: 24px; border-radius: 50%; color: #fff; font-weight: bold; font-size: 12px; display: flex; align-items: center; justify-content: center; font-family: Arial, sans-serif; flex-shrink: 0; }
        .result-main { flex: 1; }
        .result-name { font-size: 13px; font-weight: bold; }
        .result-label { font-size: 9px; letter-spacing: 1.5px; font-family: Arial, sans-serif; font-weight: bold; margin-top: 1px; }
        .result-stats { text-align: right; font-family: 'Courier New', monospace; }
        .result-pct { font-size: 15px; font-weight: bold; color: #111; }
        .result-votes { font-size: 9px; color: #888; }
        .footer-note { margin-top: 36px; padding-top: 14px; border-top: 1px solid #ddd; font-size: 9px; color: #999; text-align: center; font-family: Arial, sans-serif; }
      </style>
    </head>
    <body>
      <div class="letterhead">
        <div class="brand">ANGAZA <span>AWARDS</span></div>
        <div class="subtitle">Official Voting Results</div>
      </div>
      <div class="meta-bar">
        <span>Generated: ${generatedAt}</span>
        <span>Categories Reported: ${tally.length}</span>
      </div>
      ${categoriesHtml}
      <div class="footer-note">
        This document reflects confirmed, payment-verified votes recorded at the time of generation. &copy; ${new Date().getFullYear()} Angaza Awards — Angaza Hope Foundation.
      </div>
    </body>
    </html>`;

  const printWindow = window.open('', '_blank');
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.onload = () => {
    printWindow.focus();
    printWindow.print();
  };
}

// --- Professional PDF export of one archived cycle, organized by
// category, with the Angaza Awards letterhead and the cycle's label.
function exportCycleToPDF(cycle) {
  const generatedAt = new Date().toLocaleString('en-KE', {
    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const nominations = cycle.nominations || [];
  const votes = cycle.votes || [];

  // Group nominations by category, sorted alphabetically within each.
  const nomsByCategory = {};
  nominations.forEach((n) => {
    const cat = n.category || 'Uncategorized';
    if (!nomsByCategory[cat]) nomsByCategory[cat] = [];
    nomsByCategory[cat].push(n);
  });
  Object.values(nomsByCategory).forEach((list) =>
    list.sort((a, b) => (a.nomineeName || '').localeCompare(b.nomineeName || '')));

  // Tally votes per category/nominee from the raw archived vote records.
  const voteTally = {};
  votes.forEach((v) => {
    if (v.paymentStatus && v.paymentStatus !== 'completed') return;
    const cat = v.category || 'Uncategorized';
    const name = v.nomineeName || 'Unknown';
    voteTally[cat] = voteTally[cat] || {};
    voteTally[cat][name] = (voteTally[cat][name] || 0) + 1;
  });

  const statusBadge = (status) => {
    const map = { approved: '#2E7D32', rejected: '#B3261E', pending: '#8A8A8A', under_review: '#1565C0' };
    return `<span style="color:${map[status] || '#8A8A8A'}; font-weight:bold; text-transform:uppercase; font-size:9px;">${(status || 'pending').replace('_', ' ')}</span>`;
  };

  const categories = Array.from(new Set([...Object.keys(nomsByCategory), ...Object.keys(voteTally)])).sort();

  const sectionsHtml = categories.map((cat) => {
    const noms = nomsByCategory[cat] || [];
    const tally = voteTally[cat] || {};
    const totalVotes = Object.values(tally).reduce((a, b) => a + b, 0);
    const sortedTally = Object.entries(tally).sort((a, b) => b[1] - a[1]);

    const nomRows = noms.map((n) => `
      <tr>
        <td>${n.nomineeName || ''}</td>
        <td>${n.submitterName || ''}</td>
        <td>${statusBadge(n.status)}</td>
      </tr>`).join('') || '<tr><td colspan="3" class="muted">No nominations recorded.</td></tr>';

    const voteRows = sortedTally.map(([name, count]) => {
      const pct = totalVotes > 0 ? ((count / totalVotes) * 100).toFixed(2) : '0.00';
      return `
        <tr>
          <td>${name}</td>
          <td>${count}</td>
          <td>${pct}%</td>
        </tr>`;
    }).join('') || '<tr><td colspan="3" class="muted">No confirmed votes recorded.</td></tr>';

    return `
      <div class="category-block">
        <div class="category-header"><h2>${cat}</h2></div>

        <h3>Nominations</h3>
        <table class="data-table">
          <thead><tr><th>Nominee</th><th>Submitted By</th><th>Status</th></tr></thead>
          <tbody>${nomRows}</tbody>
        </table>

        <h3>Vote Results</h3>
        <table class="data-table">
          <thead><tr><th>Nominee</th><th>Votes</th><th>Share</th></tr></thead>
          <tbody>${voteRows}</tbody>
        </table>
      </div>`;
  }).join('');

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Angaza Awards — Cycle ${cycle.label} Archive</title>
      <style>
        @page { margin: 1.4cm; }
        * { box-sizing: border-box; }
        body { font-family: 'Georgia', 'Times New Roman', serif; color: #111; margin: 0; padding: 0 0.5cm; }
        .letterhead { text-align: center; border-bottom: 3px solid #D4AF37; padding-bottom: 16px; margin-bottom: 24px; }
        .letterhead .brand { font-size: 26px; font-weight: 900; letter-spacing: 2px; text-transform: uppercase; color: #111; }
        .letterhead .brand span { color: #D4AF37; }
        .letterhead .subtitle { font-size: 12px; letter-spacing: 3px; text-transform: uppercase; color: #666; margin-top: 4px; font-family: Arial, sans-serif; }
        .meta-bar { display: flex; justify-content: space-between; font-size: 10px; color: #777; font-family: 'Courier New', monospace; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 22px; }
        .cycle-title { text-align: center; font-size: 15px; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 24px; border: 1px solid #D4AF37; padding: 8px; border-radius: 4px; }
        .category-block { margin-bottom: 26px; page-break-inside: avoid; }
        .category-header { border-bottom: 1.5px solid #222; padding-bottom: 6px; margin-bottom: 8px; }
        .category-header h2 { font-size: 15px; text-transform: uppercase; letter-spacing: 1px; margin: 0; }
        h3 { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #777; font-family: Arial, sans-serif; margin: 10px 0 4px; }
        .data-table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 4px; }
        .data-table th { text-align: left; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; color: #888; border-bottom: 1px solid #ccc; padding: 4px 6px; font-family: Arial, sans-serif; }
        .data-table td { padding: 5px 6px; border-bottom: 1px solid #eee; }
        .muted { color: #999; font-style: italic; }
        .footer-note { margin-top: 30px; padding-top: 12px; border-top: 1px solid #ddd; font-size: 9px; color: #999; text-align: center; font-family: Arial, sans-serif; }
      </style>
    </head>
    <body>
      <div class="letterhead">
        <div class="brand">ANGAZA <span>AWARDS</span></div>
        <div class="subtitle">Official Archived Cycle Report</div>
      </div>
      <div class="cycle-title">Cycle: ${cycle.label}</div>
      <div class="meta-bar">
        <span>Generated: ${generatedAt}</span>
        <span>Archived On: ${new Date(cycle.createdAt).toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
        <span>${cycle.nominationsCount ?? nominations.length} Nominations &middot; ${cycle.votesCount ?? votes.length} Votes</span>
      </div>
      ${sectionsHtml || '<p class="muted">No category data found for this cycle.</p>'}
      <div class="footer-note">
        This document is an official archival record of the Angaza Awards "${cycle.label}" voting cycle. &copy; ${new Date().getFullYear()} Angaza Awards — Angaza Hope Foundation.
      </div>
    </body>
    </html>`;

  const printWindow = window.open('', '_blank');
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.onload = () => {
    printWindow.focus();
    printWindow.print();
  };
}

function LoginScreen({ onLoginSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data?.message || 'Invalid email or password.');
        return;
      }

      const token = data.data?.token || data.token;
      const user = data.data?.user || data.user;

      // Accept any role defined in ROLE_PERMISSIONS, not just 'admin',
      // so reviewers/viewers with scoped rights can also sign in.
      if (!token || !user?.role || !Object.keys(ROLE_PERMISSIONS).includes(user.role)) {
        setError('This account does not have admin access.');
        return;
      }

      localStorage.setItem('angaza_admin_token', token);
      localStorage.setItem('angaza_admin_role', user.role);
      onLoginSuccess({ token, role: user.role });
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060606] flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#111112] border border-gray-800 rounded-2xl p-8">
        <div className="text-center mb-8">
          <span className="block font-serif font-black text-xl text-white uppercase tracking-wider">
            ANGAZA <span style={{ color: GOLD }}>ADMIN</span>
          </span>
          <span className="block text-[10px] text-gray-500 font-mono uppercase tracking-widest mt-1">
            Secure Governance Access
          </span>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black border border-gray-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-[#D4AF37] transition-colors"
              placeholder="admin@angazaawards.com"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black border border-gray-800 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-[#D4AF37] transition-colors"
              placeholder="••••••••"
            />
          </div>
          {error && <p className="text-xs text-red-400">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-lg text-black text-xs font-bold uppercase tracking-widest font-mono transition-all disabled:opacity-50"
            style={{ backgroundColor: GOLD }}
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = {
    pending: 'bg-gray-800 text-gray-300 border-gray-700',
    under_review: 'bg-blue-950/50 text-blue-400 border-blue-500/30',
    approved: 'bg-emerald-950/50 text-emerald-400 border-emerald-500/30',
    rejected: 'bg-red-950/50 text-red-400 border-red-500/30',
  };
  return (
    <span className={`text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full border ${styles[status] || styles.pending}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

// Plain delete trigger — the actual confirmation happens in the shared
// ConfirmDialog modal rendered by the parent panel.
function DeleteButton({ onClick, disabled, busy }) {
  return (
    <button
      disabled={disabled || busy}
      onClick={onClick}
      className="px-2.5 py-1 rounded bg-gray-900 text-gray-400 border border-gray-700 hover:border-red-500/50 hover:text-red-400 disabled:opacity-40 text-[10px] font-mono uppercase"
    >
      Delete
    </button>
  );
}

// --- Shared professional confirmation dialog ---------------------------
// Used for any destructive/irreversible action (delete a record, log out).
function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger', // 'danger' | 'neutral'
  busy = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const confirmClasses = tone === 'danger'
    ? 'bg-red-600 hover:bg-red-500 text-white'
    : 'text-black hover:opacity-90';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={(e) => { if (e.target === e.currentTarget && !busy) onCancel(); }}
    >
      <div className="w-full max-w-sm bg-[#111112] border border-gray-800 rounded-2xl p-6 shadow-2xl">
        <h3 id="confirm-dialog-title" className="font-serif font-bold text-base text-white mb-2">
          {title}
        </h3>
        <p className="text-xs text-gray-400 leading-relaxed mb-6">{message}</p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-[11px] font-mono uppercase tracking-wider border border-gray-700 text-gray-300 hover:border-gray-500 disabled:opacity-40 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-lg text-[11px] font-mono uppercase tracking-wider disabled:opacity-50 transition-colors ${confirmClasses}`}
            style={tone === 'danger' ? {} : { backgroundColor: GOLD }}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function NominationsPanel({ token, role }) {
  const [nominations, setNominations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('category'); // 'category' | 'date'
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null); // nomination object awaiting confirmation

  const canApprove = can(role, 'approve');
  const canReject = can(role, 'reject');
  const canDelete = can(role, 'delete');
  const canExport = can(role, 'export');

  const fetchNominations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      const res = await fetch(`${API_BASE}/nominations?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data?.message || 'Could not load nominations.');
        return;
      }
      setNominations(data.data || []);
    } catch (err) {
      setError('Network error loading nominations.');
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter]);

  useEffect(() => {
    fetchNominations();
  }, [fetchNominations]);

  const updateStatus = async (id, status) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`${API_BASE}/nominations/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNominations((prev) => prev.map((n) => (n._id === id ? data.data : n)));
      }
    } finally {
      setUpdatingId(null);
    }
  };

  // Admin-only: permanently remove a single nomination record.
  const deleteNomination = async (id) => {
    setDeleteError('');
    setDeletingId(id);
    try {
      const res = await fetch(`${API_BASE}/nominations/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.success === false) {
        setDeleteError(data?.message || 'Could not delete this nomination.');
        return;
      }
      setNominations((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      setDeleteError('Network error deleting nomination.');
    } finally {
      setDeletingId(null);
    }
  };

  const confirmDeleteNomination = async () => {
    if (!pendingDelete) return;
    await deleteNomination(pendingDelete._id);
    setPendingDelete(null);
  };

  // Distinct categories present in the current result set, for the filter dropdown.
  const categories = useMemo(() => {
    const set = new Set(nominations.map((n) => n.category).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [nominations]);

  // Apply category filter, then sort — by category (then name) or by newest first.
  const visibleNominations = useMemo(() => {
    let list = nominations;
    if (categoryFilter) {
      list = list.filter((n) => n.category === categoryFilter);
    }
    list = [...list];
    if (sortBy === 'category') {
      list.sort((a, b) => {
        const catCmp = (a.category || '').localeCompare(b.category || '');
        if (catCmp !== 0) return catCmp;
        return (a.nomineeName || '').localeCompare(b.nomineeName || '');
      });
    } else {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    return list;
  }, [nominations, categoryFilter, sortBy]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {['', 'pending', 'under_review', 'approved', 'rejected'].map((s) => (
            <button
              key={s || 'all'}
              onClick={() => setStatusFilter(s)}
              className={`text-[10px] font-mono uppercase tracking-wider px-3 py-1.5 rounded-full border transition-colors ${
                statusFilter === s
                  ? 'bg-[#D4AF37] text-black border-transparent'
                  : 'bg-transparent text-gray-400 border-gray-800 hover:border-gray-600'
              }`}
            >
              {s ? s.replace('_', ' ') : 'All'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-[10px] font-mono uppercase tracking-wider bg-black border border-gray-800 rounded-lg px-2.5 py-1.5 text-gray-300 focus:outline-none focus:border-[#D4AF37]"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="text-[10px] font-mono uppercase tracking-wider bg-black border border-gray-800 rounded-lg px-2.5 py-1.5 text-gray-300 focus:outline-none focus:border-[#D4AF37]"
          >
            <option value="category">Sort: Category</option>
            <option value="date">Sort: Newest</option>
          </select>

          {canExport && (
            <button
              onClick={() => exportNominationsToCSV(visibleNominations)}
              disabled={visibleNominations.length === 0}
              className="text-[10px] font-mono uppercase tracking-wider px-4 py-2 rounded-lg border border-[#D4AF37]/40 text-[#D4AF37] hover:bg-[#D4AF37]/10 transition-colors disabled:opacity-40"
            >
              ⭳ Export CSV (Letterhead)
            </button>
          )}

          <button
            onClick={fetchNominations}
            disabled={loading}
            className="text-[10px] font-mono uppercase tracking-wider px-3 py-2 rounded-lg border border-gray-800 text-gray-400 hover:border-gray-600 transition-colors disabled:opacity-40"
          >
            ⟲ Refresh Now
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}
      {deleteError && <p className="text-xs text-red-400">{deleteError}</p>}

      {loading ? (
        <p className="text-xs text-gray-500 font-mono">Loading nominations…</p>
      ) : visibleNominations.length === 0 ? (
        <p className="text-xs text-gray-500 font-mono">No nominations found for this filter.</p>
      ) : (
        <div className="overflow-x-auto border border-gray-800 rounded-xl">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-black/60 text-gray-400 font-mono uppercase text-[10px] tracking-wider">
                <th className="text-left p-3">Nominee</th>
                <th className="text-left p-3">Category</th>
                <th className="text-left p-3">Submitted By</th>
                <th className="text-left p-3">Status</th>
                <th className="text-left p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleNominations.map((n) => (
                <tr key={n._id} className="border-t border-gray-800/80 text-gray-300">
                  <td className="p-3 font-semibold text-white">{n.nomineeName}</td>
                  <td className="p-3">{n.category}</td>
                  <td className="p-3">
                    <div>{n.submitterName}</div>
                    <div className="text-gray-500">{n.submitterEmail}</div>
                  </td>
                  <td className="p-3"><StatusBadge status={n.status} /></td>
                  <td className="p-3">
                    <div className="flex gap-1.5">
                      {canApprove && (
                        <button
                          disabled={updatingId === n._id || n.status === 'approved'}
                          onClick={() => updateStatus(n._id, 'approved')}
                          className="px-2.5 py-1 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-900/40 disabled:opacity-40 text-[10px] font-mono uppercase"
                        >
                          Approve
                        </button>
                      )}
                      {canReject && (
                        <button
                          disabled={updatingId === n._id || n.status === 'rejected'}
                          onClick={() => updateStatus(n._id, 'rejected')}
                          className="px-2.5 py-1 rounded bg-red-950/40 text-red-400 border border-red-500/30 hover:bg-red-900/40 disabled:opacity-40 text-[10px] font-mono uppercase"
                        >
                          Reject
                        </button>
                      )}
                      {canDelete && (
                        <DeleteButton
                          disabled={updatingId === n._id}
                          busy={deletingId === n._id}
                          onClick={() => setPendingDelete(n)}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={!!pendingDelete}
        title="Delete Nomination"
        message={
          pendingDelete
            ? `This will permanently delete the nomination for "${pendingDelete.nomineeName}" (${pendingDelete.category}). This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        tone="danger"
        busy={!!pendingDelete && deletingId === pendingDelete._id}
        onConfirm={confirmDeleteNomination}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

function VotingPanel({ token, role }) {
  const [tally, setTally] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const canExport = can(role, 'export');

  const fetchTally = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/votes/tally`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data?.message || 'Could not load voting tally.');
        return;
      }
      setTally(data.data || []);
    } catch (err) {
      setError('Network error loading voting data.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchTally();
    const interval = setInterval(fetchTally, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, [fetchTally]);

  if (loading) return <p className="text-xs text-gray-500 font-mono">Loading voting data…</p>;
  if (error) return <p className="text-xs text-red-400">{error}</p>;
  if (tally.length === 0) return <p className="text-xs text-gray-500 font-mono">No confirmed votes yet.</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">Live tally · refreshes every 30s</span>
        <div className="flex items-center gap-2">
          {canExport && (
            <button
              onClick={() => exportResultsToPDF(tally)}
              disabled={tally.length === 0}
              className="text-[10px] font-mono uppercase tracking-wider px-4 py-1.5 rounded-lg border border-[#D4AF37]/40 text-[#D4AF37] hover:bg-[#D4AF37]/10 transition-colors disabled:opacity-40 flex items-center gap-1.5"
            >
              ⭳ Export Results (PDF)
            </button>
          )}
          <button
            onClick={fetchTally}
            className="text-[10px] font-mono uppercase tracking-wider px-3 py-1.5 rounded-lg border border-gray-800 text-gray-400 hover:border-gray-600 transition-colors"
          >
            Refresh Now
          </button>
        </div>
      </div>
      {tally.map((cat) => {
        const maxVotes = Math.max(...cat.nominees.map((n) => n.votes), 1);
        return (
          <div key={cat.category} className="bg-black/40 border border-gray-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-sm font-bold text-white uppercase font-serif">{cat.category}</h4>
              <span className="text-[10px] font-mono text-[#D4AF37]">{cat.totalVotes} total votes</span>
            </div>
            <div className="space-y-3">
              {cat.nominees.map((n) => (
                <div key={n.nomineeName}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-300">{n.nomineeName}</span>
                    <span className="text-gray-500 font-mono">
                      {n.votes} votes &middot; <span className="text-[#D4AF37]">{cat.totalVotes > 0 ? ((n.votes / cat.totalVotes) * 100).toFixed(2) : '0.00'}%</span>
                    </span>
                  </div>
                  <div className="h-2 bg-gray-900 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${(n.votes / maxVotes) * 100}%`, backgroundColor: GOLD }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CyclesPanel({ token, role }) {
  const [cycles, setCycles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState('');
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);
  const [label, setLabel] = useState(String(new Date().getFullYear()));
  const [viewingCycle, setViewingCycle] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  const canClose = can(role, 'close_cycle');

  const fetchCycles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/cycles`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data?.message || 'Could not load archived cycles.');
        return;
      }
      setCycles(data.data || []);
    } catch (err) {
      setError('Network error loading archived cycles.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchCycles();
  }, [fetchCycles]);

  const confirmCloseCycle = async () => {
    setCloseError('');
    setClosing(true);
    try {
      const res = await fetch(`${API_BASE}/cycles/close`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ label }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setCloseError(data?.message || 'Could not close the voting cycle.');
        return;
      }
      setShowCloseConfirm(false);
      await fetchCycles();
    } catch (err) {
      setCloseError('Network error closing the voting cycle.');
    } finally {
      setClosing(false);
    }
  };

  const openCycle = async (id) => {
    setViewLoading(true);
    try {
      const res = await fetch(`${API_BASE}/cycles/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setViewingCycle(data.data);
      }
    } finally {
      setViewLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">
          Archived voting cycles
        </span>
        <div className="flex items-center gap-2">
          {canClose && (
            <>
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Cycle label, e.g. 2026"
                className="text-[10px] font-mono bg-black border border-gray-800 rounded-lg px-2.5 py-2 text-gray-300 focus:outline-none focus:border-[#D4AF37] w-40"
              />
              <button
                onClick={() => setShowCloseConfirm(true)}
                className="text-[10px] font-mono uppercase tracking-wider px-4 py-2 rounded-lg border border-red-500/40 text-red-400 hover:bg-red-950/30 transition-colors"
              >
                Close Voting Cycle
              </button>
            </>
          )}
          <button
            onClick={fetchCycles}
            disabled={loading}
            className="text-[10px] font-mono uppercase tracking-wider px-3 py-2 rounded-lg border border-gray-800 text-gray-400 hover:border-gray-600 transition-colors disabled:opacity-40"
          >
            ⟲ Refresh Now
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-red-400">{error}</p>}
      {closeError && <p className="text-xs text-red-400">{closeError}</p>}

      {loading ? (
        <p className="text-xs text-gray-500 font-mono">Loading archived cycles…</p>
      ) : cycles.length === 0 ? (
        <p className="text-xs text-gray-500 font-mono">No archived cycles yet. Nominations and votes will appear here after a cycle is closed.</p>
      ) : (
        <div className="overflow-x-auto border border-gray-800 rounded-xl">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-black/60 text-gray-400 font-mono uppercase text-[10px] tracking-wider">
                <th className="text-left p-3">Cycle</th>
                <th className="text-left p-3">Closed By</th>
                <th className="text-left p-3">Nominations</th>
                <th className="text-left p-3">Votes</th>
                <th className="text-left p-3">Archived On</th>
                <th className="text-left p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {cycles.map((c) => (
                <tr key={c._id} className="border-t border-gray-800/80 text-gray-300">
                  <td className="p-3 font-semibold text-white">{c.label}</td>
                  <td className="p-3 text-gray-500">{c.closedBy || '—'}</td>
                  <td className="p-3">{c.nominationsCount}</td>
                  <td className="p-3">{c.votesCount}</td>
                  <td className="p-3 text-gray-500">
                    {new Date(c.createdAt).toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </td>
                  <td className="p-3">
                    <div className="flex gap-1.5">
                      <button
                        disabled={viewLoading}
                        onClick={() => openCycle(c._id)}
                        className="px-2.5 py-1 rounded bg-blue-950/40 text-blue-400 border border-blue-500/30 hover:bg-blue-900/40 disabled:opacity-40 text-[10px] font-mono uppercase"
                      >
                        View
                      </button>
                      <button
                        disabled={viewLoading}
                        onClick={async () => {
                          const res = await fetch(`${API_BASE}/cycles/${c._id}`, {
                            headers: { Authorization: `Bearer ${token}` },
                          });
                          const data = await res.json();
                          if (res.ok && data.success) exportCycleToPDF(data.data);
                        }}
                        className="px-2.5 py-1 rounded bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/30 hover:bg-[#D4AF37]/20 disabled:opacity-40 text-[10px] font-mono uppercase"
                      >
                        ⭳ PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {viewingCycle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setViewingCycle(null); }}
        >
          <div className="w-full max-w-3xl max-h-[85vh] overflow-y-auto bg-[#111112] border border-gray-800 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif font-bold text-base text-white">
                Cycle "{viewingCycle.label}" — Archived Data
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => exportCycleToPDF(viewingCycle)}
                  className="text-[10px] font-mono uppercase tracking-wider px-3 py-1.5 rounded-lg border border-[#D4AF37]/40 text-[#D4AF37] hover:bg-[#D4AF37]/10 transition-colors"
                >
                  ⭳ Export PDF (Letterhead)
                </button>
                <button
                  onClick={() => setViewingCycle(null)}
                  className="text-gray-500 hover:text-white text-xs font-mono uppercase px-2"
                >
                  Close ✕
                </button>
              </div>
            </div>
            <p className="text-[10px] text-gray-500 font-mono uppercase tracking-wider mb-4">
              {viewingCycle.nominationsCount} nominations &middot; {viewingCycle.votesCount} votes
            </p>

            {(() => {
              const noms = viewingCycle.nominations || [];
              const votes = viewingCycle.votes || [];

              const nomsByCategory = {};
              noms.forEach((n) => {
                const cat = n.category || 'Uncategorized';
                (nomsByCategory[cat] = nomsByCategory[cat] || []).push(n);
              });

              const tallyByCategory = {};
              votes.forEach((v) => {
                if (v.paymentStatus && v.paymentStatus !== 'completed') return;
                const cat = v.category || 'Uncategorized';
                const name = v.nomineeName || 'Unknown';
                tallyByCategory[cat] = tallyByCategory[cat] || {};
                tallyByCategory[cat][name] = (tallyByCategory[cat][name] || 0) + 1;
              });

              const categories = Array.from(
                new Set([...Object.keys(nomsByCategory), ...Object.keys(tallyByCategory)]),
              ).sort((a, b) => a.localeCompare(b));

              if (categories.length === 0) {
                return <p className="text-xs text-gray-500 font-mono">No data recorded for this cycle.</p>;
              }

              return categories.map((cat) => {
                const noms2 = (nomsByCategory[cat] || []).slice().sort((a, b) => (a.nomineeName || '').localeCompare(b.nomineeName || ''));
                const tally = tallyByCategory[cat] || {};
                const totalVotes = Object.values(tally).reduce((a, b) => a + b, 0);
                const sortedTally = Object.entries(tally).sort((a, b) => b[1] - a[1]);

                return (
                  <div key={cat} className="mb-6 border border-gray-800 rounded-xl p-4">
                    <h4 className="text-sm font-bold text-white uppercase font-serif mb-3">{cat}</h4>

                    <div className="mb-4">
                      <span className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">Nominations ({noms2.length})</span>
                      <div className="overflow-x-auto mt-1">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-gray-500 font-mono uppercase text-[10px]">
                              <th className="text-left p-1.5">Nominee</th>
                              <th className="text-left p-1.5">Submitted By</th>
                              <th className="text-left p-1.5">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {noms2.length === 0 ? (
                              <tr><td colSpan={3} className="p-1.5 text-gray-600 italic">No nominations recorded.</td></tr>
                            ) : noms2.map((n, i) => (
                              <tr key={n._id || i} className="border-t border-gray-800/70 text-gray-300">
                                <td className="p-1.5 font-semibold text-white">{n.nomineeName}</td>
                                <td className="p-1.5 text-gray-400">{n.submitterName}</td>
                                <td className="p-1.5"><StatusBadge status={n.status || 'pending'} /></td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">Vote Results ({totalVotes} total)</span>
                      <div className="overflow-x-auto mt-1">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-gray-500 font-mono uppercase text-[10px]">
                              <th className="text-left p-1.5">Nominee</th>
                              <th className="text-left p-1.5">Votes</th>
                              <th className="text-left p-1.5">Share</th>
                            </tr>
                          </thead>
                          <tbody>
                            {sortedTally.length === 0 ? (
                              <tr><td colSpan={3} className="p-1.5 text-gray-600 italic">No confirmed votes recorded.</td></tr>
                            ) : sortedTally.map(([name, count]) => (
                              <tr key={name} className="border-t border-gray-800/70 text-gray-300">
                                <td className="p-1.5 font-semibold text-white">{name}</td>
                                <td className="p-1.5">{count}</td>
                                <td className="p-1.5 text-[#D4AF37]">{totalVotes > 0 ? ((count / totalVotes) * 100).toFixed(2) : '0.00'}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={showCloseConfirm}
        title="Close Voting Cycle"
        message={`This will archive all current nominations and votes under the label "${label || 'Untitled'}", then permanently clear them from the live nominations and voting tables. This cannot be undone.`}
        confirmLabel="Close & Archive"
        tone="danger"
        busy={closing}
        onConfirm={confirmCloseCycle}
        onCancel={() => setShowCloseConfirm(false)}
      />
    </div>
  );
}

export default function AdminDashboard() {
  const [token, setToken] = useState(() => localStorage.getItem('angaza_admin_token') || '');
  const [role, setRole] = useState(() => localStorage.getItem('angaza_admin_role') || '');
  const [activeSection, setActiveSection] = useState('nominations');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLoginSuccess = ({ token: t, role: r }) => {
    setToken(t);
    setRole(r);
  };

  const confirmLogout = () => {
    localStorage.removeItem('angaza_admin_token');
    localStorage.removeItem('angaza_admin_role');
    setToken('');
    setRole('');
    setShowLogoutConfirm(false);
  };

  if (!token) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

 return (
  <AdminInactivityGuard onLogout={confirmLogout}>
    <div className="min-h-screen bg-[#060606] text-gray-100 font-sans">
      <header className="border-b border-gray-800 bg-black/60">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <span className="font-serif font-black text-lg text-white uppercase tracking-wider">
            ANGAZA <span style={{ color: GOLD }}>ADMIN</span>
          </span>
          <nav className="flex items-center gap-2">
            {[
              { id: 'nominations', label: 'Nominations' },
              { id: 'voting', label: 'Voting Monitor' },
              { id: 'cycles', label: 'Archived Cycles' },
            ].map((s) => (
              <button
                key={s.id}
                onClick={() => setActiveSection(s.id)}
                className={`text-xs font-mono uppercase tracking-wider px-4 py-2 rounded-lg transition-colors ${
                  activeSection === s.id ? 'bg-[#D4AF37] text-black' : 'text-gray-400 hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            <span className="text-[10px] font-mono uppercase tracking-wider text-gray-500 border border-gray-800 rounded-full px-2.5 py-1">
              {role.replace('_', ' ')}
            </span>
            <button
              onClick={() => setShowLogoutConfirm(true)}
              className="text-xs font-mono uppercase tracking-wider text-gray-500 hover:text-red-400 transition-colors"
            >
              Log Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        {activeSection === 'nominations' && <NominationsPanel token={token} role={role} />}
        {activeSection === 'voting' && <VotingPanel token={token} role={role} />}
        {activeSection === 'cycles' && <CyclesPanel token={token} role={role} />}
      </main>

      <ConfirmDialog
        open={showLogoutConfirm}
        title="Log Out"
        message="You're about to end this admin session. Any unsaved filters or views will be reset. Continue?"
        confirmLabel="Log Out"
        tone="danger"
        onConfirm={confirmLogout}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </div>
  </AdminInactivityGuard>
);
}
