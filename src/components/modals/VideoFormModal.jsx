import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../utils/api';
import { fetchHierarchicalFolders } from '../../utils/folders';
import { resolveVideoThumbnail } from '../../utils/video';

export default function VideoFormModal({ modalState, currentFolderId, onClose, onSaved, onOpenMcq }) {
  const { role, user, activeSchool, selectedContentGroup, getActiveSchoolId, getSchoolFilterQuerySuffix, getCreatorContextForMutations } =
    useAuth();

  const [title, setTitle] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [folderId, setFolderId] = useState('');
  const [thumbUrl, setThumbUrl] = useState('');
  const [folderOptions, setFolderOptions] = useState([]);
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(modalState?.videoId);

  useEffect(() => {
    if (!modalState) return;
    setTitle(modalState.title || '');
    setVideoUrl(modalState.videoUrl || '');
    setThumbUrl(modalState.thumbnailUrl || '');

    if (modalState.videoId) {
      setFolderOptions([]);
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

    fetchHierarchicalFolders({
      includeRoot: false,
      excludeFolderId: null,
      rootOnly: false,
      schoolOnly: true,
      scopeSuffix,
    }).then((opts) => {
      if (cancelled) return;
      setFolderOptions(opts);
      const curStr = String(currentFolderId || 0);
      if (currentFolderId > 0 && opts.some((o) => o.value === curStr)) {
        setFolderId(curStr);
      } else if (opts.length > 0) {
        setFolderId(opts[0].value);
      } else {
        setFolderId('');
      }
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalState]);

  if (!modalState) return null;

  const selectedFolderOpt = folderOptions.find((o) => o.value === String(folderId));
  const breadcrumbPath = selectedFolderOpt ? selectedFolderOpt.path : '';

  async function saveVideo(openMcqsAfter = false) {
    const cleanTitle = title.trim();
    const cleanUrl = videoUrl.trim();
    const cleanThumb = thumbUrl.trim();
    if (!cleanTitle || !cleanUrl) return;

    setSaving(true);
    try {
      let createdVideoId = 0;
      if (isEdit) {
        const origUrl = String(modalState.videoUrl || '').trim();
        const origThumb = String(modalState.thumbnailUrl || '').trim();
        const autoThumbOfOrig = resolveVideoThumbnail(origUrl, null);
        const thumbWasUntouchedAuto = origThumb !== '' && cleanThumb === origThumb && origThumb === autoThumbOfOrig;
        const effectiveThumb = cleanUrl !== origUrl && thumbWasUntouchedAuto ? '' : cleanThumb;

        await apiRequest(`index.php?action=update_video&folder_id=${currentFolderId}`, {
          method: 'PUT',
          body: {
            video_id: parseInt(modalState.videoId, 10),
            title: cleanTitle,
            video_url: cleanUrl,
            thumbnail_url: effectiveThumb,
            school_id: getActiveSchoolId(),
            teacher_id: role === 'teacher' ? Number(user?.id || 0) : 0,
          },
        });
      } else {
        const fid = parseInt(folderId || '0', 10);
        const resolvedThumb = cleanThumb || resolveVideoThumbnail(cleanUrl, null);
        const creatorCtx = getCreatorContextForMutations();
        const data = await apiRequest('index.php?action=add_video', {
          method: 'POST',
          body: {
            title: cleanTitle,
            video_url: cleanUrl,
            folder_id: fid,
            thumbnail_url: resolvedThumb || null,
            school_id: creatorCtx.school_id,
            teacher_id: role === 'teacher' ? Number(user?.id || 0) : 0,
            created_by: creatorCtx.created_by,
          },
        });
        createdVideoId = Number(data.video_id || 0);
      }

      onClose();
      onSaved();
      if (openMcqsAfter && createdVideoId > 0) {
        onOpenMcq(createdVideoId, cleanTitle);
      }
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
          <h3>{isEdit ? 'Edit Video' : 'Add Video'}</h3>
          <button className="modal-dialog-close" onClick={onClose}>
            &times;
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveVideo(false);
          }}
        >
          {!isEdit && (
            <div
              style={{
                background: '#fffbeb',
                border: '1px solid #fde68a',
                color: '#92400e',
                padding: '10px 12px',
                borderRadius: 10,
                fontSize: 12,
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              🟡 <strong>Draft Policy:</strong> New videos without MCQs remain in <strong>Draft</strong> state
              (accessible only to you and School Admin) until at least 1 MCQ is added.
            </div>
          )}

          <div className="form-row">
            <label htmlFor="videoTitleInput">Video Title / Topic</label>
            <input
              type="text"
              id="videoTitleInput"
              required
              placeholder="e.g. Lecture 1 - Newton Laws"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              autoComplete="off"
            />
          </div>

          <div className="form-row">
            <label htmlFor="videoUrlInput">Video URL (YouTube or MP4)</label>
            <input
              type="url"
              id="videoUrlInput"
              required
              placeholder="https://www.youtube.com/watch?v=..."
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
            />
          </div>

          {!isEdit && (
            <div className="form-row">
              <label htmlFor="videoFolderSelect">Target Folder</label>
              <select id="videoFolderSelect" required value={folderId} onChange={(e) => setFolderId(e.target.value)}>
                {folderOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              {breadcrumbPath && (
                <small
                  style={{
                    display: 'block',
                    marginTop: 6,
                    padding: '7px 10px',
                    background: '#f1f5f9',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#334155',
                    wordBreak: 'break-word',
                  }}
                >
                  📍 Path: Root Library / {breadcrumbPath}
                </small>
              )}
            </div>
          )}

          <div className="form-row">
            <label htmlFor="videoThumbInput">Thumbnail URL (optional)</label>
            <input
              type="url"
              id="videoThumbInput"
              placeholder={
                isEdit ? 'Leave blank to auto-extract from Video URL' : 'https://example.com/video-thumb.jpg'
              }
              value={thumbUrl}
              onChange={(e) => setThumbUrl(e.target.value)}
            />
          </div>

          <div className="modal-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="modal-btn modal-btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="modal-btn modal-btn-submit" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Save Video' : 'Save as Draft'}
            </button>
            {!isEdit && (
              <button
                type="button"
                className="modal-btn"
                style={{ background: '#4f46e5', color: '#fff', border: 'none' }}
                disabled={saving}
                onClick={(e) => {
                  const form = e.currentTarget.form;
                  if (form && !form.reportValidity()) return;
                  saveVideo(true);
                }}
              >
                Save &amp; Add MCQs &rarr;
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
