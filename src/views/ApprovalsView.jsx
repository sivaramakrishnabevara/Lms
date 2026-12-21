import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import StatusAlert from '../components/StatusAlert';

export default function ApprovalsView() {
  const { getActiveSchoolId, loadPendingApprovalsBadge, bumpCatalogRefresh } = useAuth();
  const sid = getActiveSchoolId();

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  async function loadRequests() {
    setLoading(true);
    try {
      const data = await apiRequest(`index.php?action=list_delete_requests${sid > 0 ? `&school_id=${sid}` : ''}`);
      const list = Array.isArray(data.requests) ? data.requests : [];
      setRequests(list);
      loadPendingApprovalsBadge(sid);
    } catch (err) {
      setAlert({ type: 'danger', message: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sid]);

  async function handleApprove(req) {
    if (
      !window.confirm(
        `⚠️ PERMANENT ACTION:\n\nApprove deletion of folder "${req.folder_name}"?\nThis will permanently delete the folder and all nested materials.`
      )
    ) {
      return;
    }
    try {
      const data = await apiRequest('index.php?action=approve_delete_folder', {
        method: 'POST',
        body: { request_id: req.id, school_id: sid },
      });
      setAlert({
        type: 'success',
        message: data.message || `Folder "${req.folder_name}" successfully approved and deleted!`,
      });
      bumpCatalogRefresh();
      await loadRequests();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to approve deletion' });
    }
  }

  async function handleReject(req) {
    if (!window.confirm(`Reject deletion request for folder "${req.folder_name}"? The folder will NOT be deleted.`)) {
      return;
    }
    try {
      const data = await apiRequest('index.php?action=reject_delete_folder', {
        method: 'POST',
        body: { request_id: req.id },
      });
      setAlert({
        type: 'success',
        message: data.message || `Deletion request for "${req.folder_name}" was rejected.`,
      });
      await loadRequests();
    } catch (err) {
      setAlert({ type: 'danger', message: err.message || 'Failed to reject deletion' });
    }
  }

  return (
    <div className="view-panel">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="page-title">Folder Deletion Approvals</h1>
          <p className="page-subtitle">
            Review deletion requests submitted by faculty instructors. Approving will permanently delete the folder and all nested videos.
          </p>
        </div>
      </div>

      <StatusAlert alert={alert} />

      <div className="table-container">
        <div className="table-header-box">
          <h4>Teacher Deletion Requests</h4>
          <button type="button" className="btn-back" style={{ padding: '4px 10px', fontSize: 12 }} onClick={loadRequests}>
            ↻ Refresh Requests
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
            <tr>
              <th>Folder</th>
              <th>Requested By</th>
              <th>Reason</th>
              <th>Date</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Admin Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && requests.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 18 }}>
                  Loading deletion requests...
                </td>
              </tr>
            ) : requests.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--muted)', padding: 24 }}>
                  No folder deletion requests recorded.
                </td>
              </tr>
            ) : (
              requests.map((r) => {
                const isPending = r.status === 'pending';
                const isApproved = r.status === 'approved';
                return (
                  <tr key={r.id}>
                    <td>
                      <strong>📁 {r.folder_name}</strong>{' '}
                      <span style={{ color: 'var(--muted)', fontSize: 12 }}>(#{r.folder_id})</span>
                    </td>
                    <td>
                      <strong>{r.teacher_name || 'Teacher'}</strong>{' '}
                      <span style={{ color: 'var(--muted)', fontSize: 12 }}>(#{r.teacher_id})</span>
                    </td>
                    <td>
                      {r.reason ? (
                        <span style={{ fontSize: 13, color: '#334155' }}>"{r.reason}"</span>
                      ) : (
                        <span style={{ color: 'var(--muted)' }}>-</span>
                      )}
                    </td>
                    <td>
                      <small style={{ color: 'var(--muted)' }}>{r.created_at || '-'}</small>
                    </td>
                    <td>
                      {isPending ? (
                        <span
                          style={{
                            background: '#fef3c7',
                            color: '#d97706',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontWeight: 700,
                            fontSize: 12,
                          }}
                        >
                          ⏳ Pending
                        </span>
                      ) : isApproved ? (
                        <span
                          style={{
                            background: '#ecfdf5',
                            color: '#059669',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontWeight: 700,
                            fontSize: 12,
                          }}
                        >
                          ✓ Approved &amp; Deleted
                        </span>
                      ) : (
                        <span
                          style={{
                            background: '#f1f5f9',
                            color: '#64748b',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontWeight: 700,
                            fontSize: 12,
                          }}
                        >
                          ✕ Rejected
                        </span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {isPending ? (
                        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            style={{
                              padding: '5px 12px',
                              fontSize: 12,
                              background: '#fee2e2',
                              color: '#dc2626',
                              border: '1px solid #fca5a5',
                              borderRadius: 6,
                              cursor: 'pointer',
                              fontWeight: 700,
                            }}
                            onClick={() => handleApprove(r)}
                          >
                            ✓ Approve &amp; Delete
                          </button>
                          <button
                            type="button"
                            style={{
                              padding: '5px 10px',
                              fontSize: 12,
                              background: '#f1f5f9',
                              color: '#475569',
                              border: '1px solid #cbd5e1',
                              borderRadius: 6,
                              cursor: 'pointer',
                            }}
                            onClick={() => handleReject(r)}
                          >
                            ✕ Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--muted)', fontSize: 12 }}>Completed</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
