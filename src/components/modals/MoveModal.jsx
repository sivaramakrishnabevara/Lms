import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../utils/api';
import { fetchHierarchicalFolders } from '../../utils/folders';

export default function MoveModal({ modalState, onClose, onMoved }) {
  const { role, user, activeSchool, selectedContentGroup, getActiveSchoolId, getSchoolFilterQuerySuffix } = useAuth();
  const [options, setOptions] = useState([]);
  const [targetId, setTargetId] = useState('');
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    if (!modalState) return;
    let cancelled = false;
    let scopeSuffix = getSchoolFilterQuerySuffix();
    if (role === 'Superadmin' && !activeSchool && selectedContentGroup) {
      scopeSuffix =
        selectedContentGroup.school_id > 0
          ? `&school_id=${Number(selectedContentGroup.school_id)}`
          : selectedContentGroup.group_key
            ? `&owner=${encodeURIComponent(selectedContentGroup.group_key)}`
            : '';
    }
    const isFolder = modalState.type === 'folder';
    fetchHierarchicalFolders({
      includeRoot: isFolder,
      excludeFolderId: isFolder ? modalState.itemId : null,
      rootOnly: false,
      schoolOnly: true,
      scopeSuffix,
    }).then((opts) => {
      if (cancelled) return;
      setOptions(opts);
      setTargetId(opts[0]?.value ?? '');
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalState]);

  if (!modalState) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const tid = parseInt(targetId || '0', 10);
    setMoving(true);
    try {
      if (modalState.type === 'folder') {
        await apiRequest(`index.php?action=move_folder&folder_id=${modalState.itemId}`, {
          method: 'PUT',
          body: {
            parent_folder_id: tid > 0 ? tid : null,
            school_id: getActiveSchoolId(),
            teacher_id: role === 'teacher' ? Number(user?.id || 0) : 0,
          },
        });
      } else {
        await apiRequest(`index.php?action=move_video&target_folder_id=${tid}`, {
          method: 'PUT',
          body: {
            video_id: modalState.itemId,
            target_folder_id: tid,
            school_id: getActiveSchoolId(),
            teacher_id: role === 'teacher' ? Number(user?.id || 0) : 0,
          },
        });
      }
      onClose();
      onMoved();
    } catch (err) {
      window.alert(err.message);
    } finally {
      setMoving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog-box">
        <div className="modal-dialog-header">
          <h3>
            Move {modalState.type === 'folder' ? 'Folder' : 'Video'}: "{modalState.itemName}"
          </h3>
          <button className="modal-dialog-close" onClick={onClose}>
            &times;
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label>Choose destination for "{modalState.itemName}":</label>
            <select required value={targetId} onChange={(e) => setTargetId(e.target.value)}>
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="modal-actions">
            <button type="button" className="modal-btn modal-btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="modal-btn modal-btn-submit" disabled={moving}>
              {moving ? 'Moving...' : 'Confirm Move'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
