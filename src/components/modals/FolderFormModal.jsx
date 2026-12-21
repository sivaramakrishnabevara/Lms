import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../utils/api';
import { fetchHierarchicalFolders } from '../../utils/folders';

export default function FolderFormModal({ modalState, currentFolderId, onClose, onSaved }) {
  const {
    role,
    user,
    isAdminLike,
    activeSchool,
    selectedContentGroup,
    getActiveSchoolId,
    getSchoolFilterQuerySuffix,
    getCreatorContextForMutations,
  } = useAuth();

  const [folderName, setFolderName] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [parentId, setParentId] = useState('0');
  const [classId, setClassId] = useState('0');
  const [teacherId, setTeacherId] = useState('0');
  const [parentOptions, setParentOptions] = useState([]);
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(modalState?.folderId);

  useEffect(() => {
    if (!modalState) return;
    setFolderName(modalState.currentName || '');
    setThumbnailUrl('');
    setClassId('0');
    setTeacherId('0');

    if (modalState.folderId) {
      setParentOptions([]);
      setClasses([]);
      setTeachers([]);
      return;
    }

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

    Promise.all([
      fetchHierarchicalFolders({
        includeRoot: true,
        excludeFolderId: null,
        rootOnly: false,
        schoolOnly: true,
        scopeSuffix,
      }),
      apiRequest(`index.php?action=create_folder_meta${getSchoolFilterQuerySuffix()}`).catch(() => ({})),
    ]).then(([opts, meta]) => {
      if (cancelled) return;
      setParentOptions(opts);
      const curStr = String(currentFolderId || 0);
      setParentId(opts.some((o) => o.value === curStr) ? curStr : '0');

      const clsList = Array.isArray(meta?.classes) ? meta.classes : [];
      const teaList = Array.isArray(meta?.teachers) ? meta.teachers : [];
      setClasses(clsList);
      setTeachers(teaList);
      if (role === 'teacher' && clsList.length === 1 && Number(currentFolderId || 0) === 0) {
        setClassId(String(clsList[0].id));
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalState]);

  if (!modalState) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const name = folderName.trim();
    if (!name) return;

    setSaving(true);
    try {
      if (isEdit) {
        await apiRequest(`index.php?action=update_folder&folder_id=${modalState.folderId}`, {
          method: 'PUT',
          body: {
            folder_name: name,
            school_id: getActiveSchoolId(),
            teacher_id: role === 'teacher' ? Number(user?.id || 0) : 0,
          },
        });
      } else {
        const creatorCtx = getCreatorContextForMutations();
        const selTeaId = parseInt(teacherId || '0', 10);
        const selClsId = parseInt(classId || '0', 10);
        const pNum = parseInt(parentId || '0', 10);
        await apiRequest('index.php?action=create_folder', {
          method: 'POST',
          body: {
            folder_name: name,
            thumbnail_url: thumbnailUrl.trim() || null,
            parent_folder_id: pNum > 0 ? pNum : null,
            class_id: selClsId > 0 ? selClsId : 0,
            school_id: creatorCtx.school_id,
            teacher_id: role === 'teacher' ? Number(user?.id || 0) : selTeaId > 0 ? selTeaId : 0,
            created_by: creatorCtx.created_by,
          },
        });
      }
      onClose();
      onSaved();
    } catch (err) {
      window.alert(err.message);
    } finally {
      setSaving(false);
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
          <h3>{isEdit ? `Rename Folder: "${modalState.currentName}"` : 'Create New Folder'}</h3>
          <button className="modal-dialog-close" onClick={onClose}>
            &times;
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <label htmlFor="folderNameInput">Folder Name</label>
            <input
              type="text"
              id="folderNameInput"
              required
              placeholder="e.g. Physics Mechanics"
              value={folderName}
              onChange={(e) => setFolderName(e.target.value)}
              autoFocus
              autoComplete="off"
            />
          </div>

          {!isEdit && (
            <div className="form-row">
              <label htmlFor="folderParentSelect">Parent Location</label>
              <select id="folderParentSelect" value={parentId} onChange={(e) => setParentId(e.target.value)}>
                {parentOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!isEdit && classes.length > 0 && (
            <div className="form-row">
              <label htmlFor="folderClassSelect">Class Assignment (Optional — auto-detected inside Class folders)</label>
              <select id="folderClassSelect" value={classId} onChange={(e) => setClassId(e.target.value)}>
                <option value="0">-- Auto / Inherit from Parent --</option>
                {classes.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    Class {c.class}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!isEdit && isAdminLike && teachers.length > 0 && (
            <div className="form-row">
              <label htmlFor="folderTeacherSelect">Assign Teacher (Optional — stored as folder owner)</label>
              <select id="folderTeacherSelect" value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                <option value="0">-- School-Wide / No Specific Teacher --</option>
                {teachers.map((t) => (
                  <option key={t.id} value={String(t.id)}>
                    {t.name} ({t.sct_id || `#${t.id}`})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="form-row">
            <label htmlFor="folderThumbnailInput">Thumbnail URL (optional)</label>
            <input
              type="url"
              id="folderThumbnailInput"
              placeholder="https://example.com/thumb.jpg"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="modal-btn modal-btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="modal-btn modal-btn-submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
