import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../utils/api';
import { resolveVideoThumbnail, handleVideoThumbFallback } from '../utils/video';
import VideoWatchModal from '../components/modals/VideoWatchModal';
import FolderFormModal from '../components/modals/FolderFormModal';
import VideoFormModal from '../components/modals/VideoFormModal';
import McqModal from '../components/modals/McqModal';
import MoveModal from '../components/modals/MoveModal';

export default function CatalogView() {
  const {
    role,
    user,
    isAdminLike,
    activeSchool,
    activeStudentIdForBrowse,
    selectedContentGroup,
    setSelectedContentGroup,
    setActiveView,
    exitToSuperadminHome,
    getSchoolFilterQuerySuffix,
    getActiveSchoolId,
    canModifyContentItem,
    catalogNavIntent,
    catalogRefreshTick,
  } = useAuth();

  const [currentFolderId, setCurrentFolderId] = useState(0);
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [viewTitle, setViewTitle] = useState('Folders');
  const [viewSubtitle, setViewSubtitle] = useState('Loading your folders...');
  const [foldersSectionLabel, setFoldersSectionLabel] = useState('Folders');

  const [contentGroups, setContentGroups] = useState([]);
  const [folders, setFolders] = useState([]);
  const [videos, setVideos] = useState([]);
  const [isRootFoldersView, setIsRootFoldersView] = useState(true);

  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('Loading library...');
  const [errorMsg, setErrorMsg] = useState('');
  const [emptyInfo, setEmptyInfo] = useState(null);
  const [searchFilter, setSearchFilter] = useState('');
  const [globalSearchLoading, setGlobalSearchLoading] = useState(false);
  const [globalSearchError, setGlobalSearchError] = useState('');
  const [globalSearchFolders, setGlobalSearchFolders] = useState([]);
  const [globalSearchVideos, setGlobalSearchVideos] = useState([]);

  useEffect(() => {
    const q = searchFilter.trim();
    if (!q) {
      setGlobalSearchLoading(false);
      setGlobalSearchError('');
      setGlobalSearchFolders([]);
      setGlobalSearchVideos([]);
      return undefined;
    }
    let cancelled = false;
    setGlobalSearchLoading(true);
    setGlobalSearchError('');
    const timer = setTimeout(async () => {
      try {
        const data = await apiRequest(
          `index.php?action=search&q=${encodeURIComponent(q)}${getSchoolFilterQuerySuffix()}`
        );
        if (cancelled) return;
        setGlobalSearchFolders(Array.isArray(data.folders) ? data.folders : []);
        setGlobalSearchVideos(Array.isArray(data.videos) ? data.videos : []);
      } catch (err) {
        if (cancelled) return;
        setGlobalSearchError(err.message || 'Search failed.');
        setGlobalSearchFolders([]);
        setGlobalSearchVideos([]);
      } finally {
        if (!cancelled) setGlobalSearchLoading(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchFilter]);

  const [watchVideo, setWatchVideo] = useState(null);
  const [folderModal, setFolderModal] = useState(null);
  const [videoModal, setVideoModal] = useState(null);
  const [mcqModal, setMcqModal] = useState(null);
  const [moveModal, setMoveModal] = useState(null);

  const isTeacher = role === 'teacher';
  const canManage = isAdminLike || isTeacher;

  async function loadAdminRoot(group, customTitle, customSubtitle) {
    const ownerKey = group ? group.group_key || 'Superadmin' : '';
    const ownerParam = ownerKey ? `&owner=${encodeURIComponent(ownerKey)}` : '';

    setLoading(true);
    setLoadingText(group ? `Fetching ${group.label} root folders...` : 'Loading class folders...');
    setErrorMsg('');
    setContentGroups([]);
    setIsRootFoldersView(true);

    if (customTitle) {
      setViewTitle(customTitle);
      setViewSubtitle(customSubtitle || '');
    } else if (group) {
      setViewTitle(group.type === 'superadmin' ? '🛡️ Superadmin Root Library' : `🏫 ${group.label}`);
      setViewSubtitle(`Showing top-level folders & videos created by ${group.label}.`);
      setFoldersSectionLabel('Root Folders');
    } else {
      setViewTitle('Class & Course Library');
      setViewSubtitle('Select a Class folder to view or add materials specific to your school.');
      setFoldersSectionLabel('Classes & Folders');
    }

    try {
      const data = await apiRequest(`index.php?action=get_tree&folder_id=0${getSchoolFilterQuerySuffix()}${ownerParam}`);
      const fList = Array.isArray(data.folders) ? data.folders : [];
      const vList = Array.isArray(data.videos) ? data.videos : Array.isArray(data.Videos) ? data.Videos : [];
      setFolders(fList);
      setVideos(vList);
      if (fList.length === 0 && vList.length === 0) {
        setEmptyInfo({
          title: group ? `No Folders in ${group.label}` : 'No Class Folders',
          desc: 'No folders or videos were found yet.',
        });
      } else {
        setEmptyInfo(null);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not load root folders.');
      setFolders([]);
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }

  async function loadStudentRoot(group, customTitle, customSubtitle) {
    const ownerKey = group ? group.group_key || '' : '';
    const stuId = role === 'parent' ? activeStudentIdForBrowse || 0 : user?.id || 0;
    const ownerParam = ownerKey ? `&owner=${encodeURIComponent(ownerKey)}` : '';

    setLoading(true);
    setLoadingText('Loading your assigned classes...');
    setErrorMsg('');
    setContentGroups([]);

    try {
      const data = await apiRequest(`index.php?action=student_login&stu_id=${stuId}${ownerParam}`);
      const assignedClasses = data.assigned_folders || [];
      const subjects = data.subjects || [];
      const topVideos = Array.isArray(data.videos) ? data.videos : [];
      const isSingleExpanded = Boolean(data.expanded_single_class);

      if (customTitle) {
        setViewTitle(customTitle);
        setViewSubtitle(customSubtitle || '');
        setFoldersSectionLabel(isSingleExpanded ? 'Subjects & Folders' : 'Assigned Courses & Classes');
      } else if (isSingleExpanded && data.single_class_folder) {
        const clsLabel = data.single_class_folder.folder_name || `Class ${data.student?.class_name || ''}`;
        setViewTitle(clsLabel);
        setViewSubtitle(`Subjects and materials inside ${clsLabel}.`);
        setFoldersSectionLabel('Subjects & Folders');
      } else {
        setViewTitle(
          group
            ? group.type === 'superadmin'
              ? '🛡️ Superadmin Shared Classes'
              : `🏫 ${group.label} Content`
            : 'My Classes & Courses'
        );
        setViewSubtitle('Classes and additional courses assigned to your student profile.');
        setFoldersSectionLabel('Assigned Courses & Classes');
      }

      const listToDisplay = assignedClasses.length > 0 ? assignedClasses : isSingleExpanded ? [] : subjects;
      setIsRootFoldersView(!isSingleExpanded);
      setFolders(listToDisplay);
      setVideos(topVideos);

      if (listToDisplay.length === 0 && topVideos.length === 0) {
        setEmptyInfo({
          title: isSingleExpanded ? 'No Subjects Yet' : 'No Classes Assigned',
          desc: isSingleExpanded
            ? 'No subjects or videos have been added to your class folder yet.'
            : 'Your account has not been assigned any class folders yet. Please contact your administrator.',
        });
      } else {
        setEmptyInfo(null);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not load your classes.');
      setFolders([]);
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }

  async function openContentGroup(group, addToHistory = true) {
    if (!group) {
      navigateToRoot();
      return;
    }
    setSelectedContentGroup(group);
    setCurrentFolderId(0);
    const labelText = group.type === 'superadmin' ? `🛡️ ${group.label}` : `🏫 ${group.label}`;
    if (addToHistory) {
      setBreadcrumbs((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.id === 0 && last.group?.group_key === group.group_key) return prev;
        return [...prev, { id: 0, name: labelText, group }];
      });
    }
    if (canManage) {
      await loadAdminRoot(group);
    } else {
      await loadStudentRoot(group);
    }
  }

  async function loadContentGroupsHome() {
    const isMaster = role === 'Superadmin' && !activeSchool;
    setLoading(true);
    setLoadingText('Loading content groups...');
    setErrorMsg('');
    setFolders([]);
    setVideos([]);
    setViewTitle(isMaster ? 'Master Content Library' : 'Learning Library');
    setViewSubtitle(
      isMaster
        ? 'Content grouped by Superadmin and each registered school. Click any source to browse its root folders.'
        : 'Select a content source below to open its folders and video lectures.'
    );
    setFoldersSectionLabel(isMaster ? 'Schools & Superadmin Sources' : 'Available Sources');

    try {
      const data = await apiRequest(`index.php?action=get_content_groups${getSchoolFilterQuerySuffix()}`);
      const groups = Array.isArray(data.groups) ? data.groups : [];
      if (!isMaster && groups.length === 1) {
        const onlyGroup = groups[0];
        const labelText = onlyGroup.type === 'superadmin' ? `🛡️ ${onlyGroup.label}` : `🏫 ${onlyGroup.label}`;
        setBreadcrumbs([{ id: 0, name: labelText, group: onlyGroup }]);
        await openContentGroup(onlyGroup, false);
        return;
      }
      setContentGroups(groups);
      if (groups.length === 0) {
        setEmptyInfo({ title: 'No Content Sources', desc: 'No content groups are available yet.' });
      } else {
        setEmptyInfo(null);
      }
    } catch (err) {
      setErrorMsg(err.message);
      setContentGroups([]);
    } finally {
      setLoading(false);
    }
  }

  async function openFolder(folderId, folderName, addToHistory = true) {
    setLoading(true);
    setLoadingText(`Opening ${folderName}...`);
    setErrorMsg('');
    setContentGroups([]);
    setCurrentFolderId(Number(folderId));
    setIsRootFoldersView(false);

    if (addToHistory) {
      setBreadcrumbs((prev) => {
        const last = prev[prev.length - 1];
        if (last && Number(last.id) === Number(folderId)) return prev;
        return [...prev, { id: Number(folderId), name: folderName }];
      });
    }

    setViewTitle(folderName);
    setViewSubtitle(`Browsing contents of ${folderName}`);
    setFoldersSectionLabel('Subfolders');

    try {
      const ownerKey = selectedContentGroup ? selectedContentGroup.group_key || '' : '';
      const ownerParam = ownerKey ? `&owner=${encodeURIComponent(ownerKey)}` : '';
      const data = await apiRequest(
        `index.php?action=get_tree&folder_id=${Number(folderId)}${getSchoolFilterQuerySuffix()}${ownerParam}`
      );
      const subfolders = Array.isArray(data.folders) ? data.folders : [];
      const vList = Array.isArray(data.videos) ? data.videos : Array.isArray(data.Videos) ? data.Videos : [];
      setFolders(subfolders);
      setVideos(vList);

      if (subfolders.length === 0 && vList.length === 0) {
        setEmptyInfo({
          title: 'Empty Folder',
          desc: 'No subfolders or video lectures have been uploaded in this section yet.',
        });
      } else {
        setEmptyInfo(null);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Access Denied: Failed to load folder materials.');
      setFolders([]);
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }

  function navigateToRoot(customTitle = '', customSubtitle = '') {
    setCurrentFolderId(0);
    setSelectedContentGroup(null);

    if (role === 'Superadmin' && !activeSchool) {
      setBreadcrumbs([{ id: -1, name: 'All Sources' }]);
      loadContentGroupsHome();
      return;
    }

    const rootLabel = canManage ? 'Class Library' : 'Assigned Classes';
    setBreadcrumbs([{ id: 0, name: rootLabel }]);
    if (canManage) {
      loadAdminRoot(null, customTitle, customSubtitle);
    } else {
      loadStudentRoot(null, customTitle, customSubtitle);
    }
  }

  function navigateUp() {
    if (breadcrumbs.length > 1) {
      const next = breadcrumbs.slice(0, -1);
      setBreadcrumbs(next);
      const prev = next[next.length - 1];
      if (prev.id === -1) {
        navigateToRoot();
      } else if (prev.id === 0) {
        openContentGroup(prev.group || selectedContentGroup, false);
      } else {
        openFolder(prev.id, prev.name, false);
      }
    } else if (role === 'parent') {
      setActiveView('parent');
    }
  }

  function refreshCurrentView() {
    if (currentFolderId === 0) {
      if (selectedContentGroup) {
        openContentGroup(selectedContentGroup, false);
      } else {
        navigateToRoot();
      }
    } else {
      const curr = breadcrumbs[breadcrumbs.length - 1];
      openFolder(currentFolderId, curr?.name || 'Folder', false);
    }
  }

  useEffect(() => {
    setSearchFilter('');
    navigateToRoot(catalogNavIntent.customTitle || '', catalogNavIntent.customSubtitle || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogNavIntent.nonce, activeSchool?.id, activeStudentIdForBrowse, role]);

  useEffect(() => {
    if (catalogRefreshTick > 0) {
      refreshCurrentView();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogRefreshTick]);

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key !== 'Escape') return;
      if (watchVideo) setWatchVideo(null);
      else if (mcqModal) setMcqModal(null);
      else if (folderModal) setFolderModal(null);
      else if (videoModal) setVideoModal(null);
      else if (moveModal) setMoveModal(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [watchVideo, mcqModal, folderModal, videoModal, moveModal]);

  async function handleDeleteFolder(f) {
    const name = f.folder_name || 'Untitled Folder';
    if (!window.confirm(`Are you sure you want to delete "${name}" and all its subfolders and videos? This cannot be undone.`)) {
      return;
    }
    try {
      await apiRequest(`index.php?action=folder&folder_id=${f.folder_id}${getSchoolFilterQuerySuffix()}`, {
        method: 'DELETE',
      });
      refreshCurrentView();
    } catch (err) {
      window.alert(err.message);
    }
  }

  async function handleTeacherRequestDelete(f) {
    const name = f.folder_name || 'Untitled Folder';
    if (f.delete_pending) {
      window.alert(`Folder "${name}" already has a deletion request pending Admin approval.`);
      return;
    }
    const reason = window.prompt(
      `⚠️ Teacher Notice:\nFolder deletion requires Administrator Approval.\n\nEnter an optional reason for requesting deletion of "${name}":`,
      ''
    );
    if (reason === null) return;

    try {
      const data = await apiRequest('index.php?action=request_delete_folder', {
        method: 'POST',
        body: {
          folder_id: f.folder_id,
          teacher_id: user?.id || 0,
          teacher_name: user?.name || 'Teacher',
          school_id: getActiveSchoolId(),
          reason: reason.trim(),
        },
      });
      window.alert(`✅ ${data.message || 'Deletion request sent to Admin!'}`);
      refreshCurrentView();
    } catch (err) {
      window.alert(err.message || 'Failed to submit deletion request.');
    }
  }

  async function handleDeleteVideo(v) {
    const title = v.video_title || 'Untitled Video';
    if (!window.confirm(`Are you sure you want to delete the video "${title}"?`)) return;
    try {
      await apiRequest(`index.php?action=video&folder_id=${currentFolderId}&vid=${v.video_id}${getSchoolFilterQuerySuffix()}`, {
        method: 'DELETE',
      });
      refreshCurrentView();
    } catch (err) {
      window.alert(err.message);
    }
  }

  async function handleDeleteAllVideoMcqs(v) {
    if (role !== 'admin' && role !== 'Superadmin') return;
    const title = v.video_title || `Video #${v.video_id}`;
    const mcqCount = Number(v.mcq_count || 0);
    if (
      !window.confirm(
        `Delete all ${mcqCount} MCQs for "${title}"? The video will revert to DRAFT state until new MCQs are added.`
      )
    ) {
      return;
    }
    try {
      await apiRequest(`mcqs.php?video_id=${v.video_id}${getSchoolFilterQuerySuffix()}`, {
        method: 'DELETE',
      });
      refreshCurrentView();
    } catch (err) {
      window.alert(err.message || 'Could not delete MCQs for this video.');
    }
  }

  const showBack = breadcrumbs.length > 1 || role === 'parent';
  const showSuperHomeBtn = role === 'Superadmin' && !activeSchool;
  const qNorm = searchFilter.trim().toLowerCase();
  const visibleGroups = !qNorm
    ? contentGroups
    : contentGroups.filter((g) => `${g.label || ''} ${g.shortcode || ''}`.toLowerCase().includes(qNorm));
  const visibleFolders = !qNorm
    ? folders
    : folders.filter((f) => `${f.folder_name || ''} ${f.teacher_name || ''} ${f.class_name || ''}`.toLowerCase().includes(qNorm));
  const visibleVideos = !qNorm
    ? videos
    : videos.filter((v) => `${v.video_title || ''} ${v.teacher_name || ''}`.toLowerCase().includes(qNorm));
  const hasAnyItems = contentGroups.length > 0 || folders.length > 0 || videos.length > 0;

  return (
    <div className="view-panel">
      <nav className="breadcrumb-nav" aria-label="Breadcrumb">
        {role === 'parent' && (
          <>
            <button type="button" className="crumb-item" onClick={() => setActiveView('parent')}>
              👨‍👩‍👧 My Children
            </button>
            <span className="crumb-separator">/</span>
          </>
        )}
        {breadcrumbs.map((crumb, idx) => {
          const isLast = idx === breadcrumbs.length - 1;
          return (
            <React.Fragment key={`${crumb.id}-${idx}`}>
              {idx > 0 && <span className="crumb-separator">/</span>}
              <button
                type="button"
                className={`crumb-item ${isLast ? 'active' : ''}`}
                onClick={() => {
                  if (isLast) return;
                  const next = breadcrumbs.slice(0, idx + 1);
                  setBreadcrumbs(next);
                  if (crumb.id === -1) navigateToRoot();
                  else if (crumb.id === 0) openContentGroup(crumb.group || selectedContentGroup, false);
                  else openFolder(crumb.id, crumb.name, false);
                }}
              >
                {crumb.name}
              </button>
            </React.Fragment>
          );
        })}
      </nav>

      <div className="page-header">
        <div>
          <h1 className="page-title">{viewTitle}</h1>
          <p className="page-subtitle">{viewSubtitle}</p>
        </div>

        <div className="header-actions" style={{ flexWrap: 'wrap' }}>
          <input
            type="search"
            className="catalog-search-input"
            placeholder="Search all folders or videos (e.g. unit-1)..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
          />
          {showSuperHomeBtn && (
            <button type="button" className="btn-back" onClick={exitToSuperadminHome}>
              &larr; All Schools
            </button>
          )}
          {showBack && (
            <button type="button" className="btn-back" onClick={navigateUp}>
              &larr; Back
            </button>
          )}
          {canManage && (
            <>
              <button
                type="button"
                className="btn-admin btn-admin-primary"
                onClick={() => setFolderModal({ folderId: null, currentName: '' })}
              >
                <span>＋</span> New Folder
              </button>
              <button
                type="button"
                className="btn-admin btn-admin-secondary"
                onClick={() => setVideoModal({ videoId: null, title: '' })}
              >
                <span>＋</span> Add Video
              </button>
            </>
          )}
        </div>
      </div>

      {qNorm && (
        <div style={{ marginBottom: 22 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: 14,
            }}
          >
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
              {globalSearchLoading
                ? `Searching all folders & videos for "${searchFilter.trim()}"...`
                : `Search results for "${searchFilter.trim()}" — ${globalSearchFolders.length} folder${
                    globalSearchFolders.length === 1 ? '' : 's'
                  }, ${globalSearchVideos.length} video${globalSearchVideos.length === 1 ? '' : 's'}`}
            </div>
            <button
              type="button"
              className="btn-back"
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={() => setSearchFilter('')}
            >
              ✕ Clear Search
            </button>
          </div>

          {globalSearchError && (
            <div style={{ padding: 12, color: '#dc2626', fontSize: 13, background: '#fef2f2', borderRadius: 10, marginBottom: 12 }}>
              {globalSearchError}
            </div>
          )}

          {!globalSearchLoading && !globalSearchError && globalSearchFolders.length === 0 && globalSearchVideos.length === 0 && (
            <div style={{ padding: 26, textAlign: 'center', border: '1px dashed #cbd5e1', borderRadius: 12, background: '#f8fafc' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a' }}>
                No matches found for "{searchFilter.trim()}"
              </div>
              <p style={{ fontSize: 13, color: 'var(--muted)', margin: '6px 0 12px' }}>
                Try a shorter keyword like "unit" or "chapter".
              </p>
              <button type="button" className="btn-back" onClick={() => setSearchFilter('')}>
                Clear Search
              </button>
            </div>
          )}

          {!globalSearchLoading && globalSearchFolders.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 10px' }}>
                Folders ({globalSearchFolders.length})
              </h3>
              <div className="grid-folders">
                {globalSearchFolders.map((f) => (
                  <div
                    key={f.folder_id}
                    className="card-folder"
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      setSearchFilter('');
                      openFolder(f.folder_id, f.folder_name || 'Folder', true);
                    }}
                  >
                    <div className="folder-clickable">
                      <div className="folder-icon-box" style={{ background: '#eef2ff' }}>
                        📁
                      </div>
                      <div className="folder-details">
                        <div className="folder-name">{f.folder_name}</div>
                        {(f.folder_path || f.parent_path) && (
                          <div style={{ fontSize: 11.5, color: '#4f46e5', fontWeight: 600, marginTop: 3 }}>
                            {f.folder_path || f.parent_path}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!globalSearchLoading && globalSearchVideos.length > 0 && (
            <div>
              <h3 style={{ fontSize: 14, fontWeight: 700, margin: '0 0 10px' }}>
                Videos ({globalSearchVideos.length})
              </h3>
              <div className="grid-videos">
                {globalSearchVideos.map((v) => (
                  <div
                    key={v.video_id}
                    className="video-card"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setWatchVideo(v)}
                  >
                    <div className="video-card-body" style={{ padding: 14 }}>
                      <div className="video-title">🎬 {v.video_title}</div>
                      {v.folder_path && (
                        <div style={{ fontSize: 11.5, color: '#4f46e5', fontWeight: 600, marginTop: 4 }}>
                          {v.folder_path}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            padding: '14px 18px',
            borderRadius: 12,
            marginBottom: 20,
          }}
        >
          <span style={{ fontSize: 20 }}>⚠️</span>
          <div>{errorMsg}</div>
        </div>
      )}

      {!qNorm && loading && (
        <div style={{ textAlign: 'center', padding: '50px 0' }}>
          <div className="loader" />
          <div style={{ marginTop: 10, color: 'var(--muted)', fontWeight: 600 }}>{loadingText}</div>
        </div>
      )}

      {!qNorm && <div style={{ opacity: loading ? 0.4 : 1 }}>
        {visibleGroups.length > 0 && (
          <section>
            <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>
              <span>{foldersSectionLabel}</span>
              <span className="badge-count">{visibleGroups.length}</span>
            </h2>
            <div className="grid-folders">
              {visibleGroups.map((g) => {
                const isSuper = g.type === 'superadmin';
                return (
                  <div key={g.group_key} className="card-folder">
                    <div className="folder-clickable" onClick={() => openContentGroup(g, true)}>
                      <div className="folder-icon-box" style={{ background: isSuper ? '#eef2ff' : '#ecfdf5' }}>
                        {isSuper ? '🛡️' : '🏫'}
                      </div>
                      <div className="folder-details">
                        <div className="folder-title">
                          {g.label}
                          {g.shortcode && (
                            <span
                              style={{
                                background: isSuper ? '#eef2ff' : '#ecfdf5',
                                color: isSuper ? '#4338ca' : '#047857',
                                border: `1px solid ${isSuper ? '#c7d2fe' : '#a7f3d0'}`,
                                padding: '2px 7px',
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 800,
                                marginLeft: 6,
                              }}
                            >
                              {g.shortcode}
                            </span>
                          )}
                        </div>
                        <div className="folder-meta">
                          {isSuper ? 'Shared Curriculum Content' : 'School Content Library'}
                        </div>
                      </div>
                    </div>
                    <div style={{ color: '#94a3b8', fontSize: 16, fontWeight: 700 }}>&rarr;</div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {contentGroups.length === 0 && visibleFolders.length > 0 && (
          <section>
            <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>
              <span>{foldersSectionLabel}</span>
              <span className="badge-count">{visibleFolders.length}</span>
            </h2>
            <div className="grid-folders">
              {visibleFolders.map((f) => {
                const id = f.folder_id;
                const name = f.folder_name || 'Untitled Folder';
                const isPending = Boolean(f.delete_pending);
                const showOwner =
                  typeof f.show_owner_badge === 'boolean'
                    ? f.show_owner_badge
                    : role === 'Superadmin' && !activeSchool;
                const shownOwner = f.display_created_by || f.created_by;
                const isSuperOwner = !shownOwner || shownOwner === 'Superadmin';
                const creatorTag = showOwner
                  ? isSuperOwner
                    ? canManage
                      ? ' · 🛡️ Superadmin'
                      : ''
                    : ` · 🏫 ${shownOwner}`
                  : '';
                const teacherTag = f.teacher_name ? ` · 👨‍🏫 ${f.teacher_name}` : '';
                const classTag = f.class_name ? ` · 📚 Class ${f.class_name}` : '';
                const baseLabel = isRootFoldersView
                  ? isAdminLike
                    ? 'Root Folder'
                    : isTeacher
                      ? 'Class / Course'
                      : 'Class Module'
                  : 'Subfolder';
                const metaText = `${baseLabel}${classTag}${teacherTag}${creatorTag}`;
                const canEditThisFolder =
                  typeof f.can_edit === 'boolean' ? f.can_edit : canManage && canModifyContentItem(f.created_by);

                return (
                  <div key={id} className="card-folder">
                    <div className="folder-clickable" onClick={() => openFolder(id, name, true)}>
                      {f.thumbnail_url ? (
                        <img src={f.thumbnail_url} alt={name} className="folder-thumb-img" />
                      ) : (
                        <div className="folder-icon-box">{isRootFoldersView ? '📚' : '📁'}</div>
                      )}
                      <div className="folder-details">
                        <div className="folder-title" title={name}>
                          {name}
                          {isPending && (
                            <span
                              style={{
                                background: '#fef3c7',
                                color: '#b45309',
                                fontSize: 11,
                                fontWeight: 700,
                                padding: '2px 7px',
                                borderRadius: 6,
                                marginLeft: 6,
                                border: '1px solid #fde68a',
                              }}
                            >
                              ⏳ Deletion Pending
                            </span>
                          )}
                        </div>
                        <div className="folder-meta">{metaText}</div>
                      </div>
                    </div>

                    {canEditThisFolder ? (
                      <div className="card-actions">
                        <button
                          type="button"
                          className="action-btn"
                          title="Rename folder"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFolderModal({ folderId: id, currentName: name });
                          }}
                        >
                          ✏️
                        </button>
                        <button
                          type="button"
                          className="action-btn btn-move"
                          title="Move folder"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMoveModal({ type: 'folder', itemId: id, itemName: name });
                          }}
                        >
                          📦
                        </button>
                        {isAdminLike ? (
                          <button
                            type="button"
                            className="action-btn btn-delete"
                            title="Delete folder and contents"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteFolder(f);
                            }}
                          >
                            🗑️
                          </button>
                        ) : (
                          isTeacher && (
                            <button
                              type="button"
                              className="action-btn btn-delete"
                              title={
                                isPending
                                  ? 'Deletion is pending Admin approval'
                                  : 'Request Folder Deletion (Requires Admin Approval)'
                              }
                              style={isPending ? { opacity: 0.6, cursor: 'not-allowed' } : undefined}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleTeacherRequestDelete(f);
                              }}
                            >
                              {isPending ? '⏳' : '🗑️'}
                            </button>
                          )
                        )}
                      </div>
                    ) : (
                      <div style={{ color: '#cbd5e1', fontSize: 16 }}>&rarr;</div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {visibleVideos.length > 0 && (
          <section style={{ marginTop: 30 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>
              <span>Video Lectures</span>
              <span className="badge-count">{visibleVideos.length}</span>
            </h2>
            <div className="grid-videos">
              {visibleVideos.map((v) => {
                const vid = v.video_id;
                const title = v.video_title || 'Untitled Video';
                const url = v.video_url || '';
                const thumb = resolveVideoThumbnail(url, v.thumbnail_url);
                const isDraft = v.status === 'draft' || v.is_draft === true;
                const mcqCount = Number(v.mcq_count || 0);
                const canEditThisVideo =
                  typeof v.can_edit === 'boolean' ? v.can_edit : canManage && canModifyContentItem(v.created_by);
                const canManageMcqs = typeof v.can_manage_mcqs === 'boolean' ? v.can_manage_mcqs : canEditThisVideo;
                const canTakeQuiz = typeof v.can_take_quiz === 'boolean' ? v.can_take_quiz : !isDraft && mcqCount > 0;
                const showOwner =
                  typeof v.show_owner_badge === 'boolean'
                    ? v.show_owner_badge
                    : role === 'Superadmin' && !activeSchool;
                const ownerParts = [];
                if (v.teacher_name) ownerParts.push(`👨‍🏫 ${v.teacher_name}`);
                if (showOwner && v.created_by && v.created_by !== 'Superadmin') ownerParts.push(`🏫 ${v.created_by}`);

                const openPlayer = () => setWatchVideo({ video_id: vid, title, url, mcqCount, canManageMcqs });

                return (
                  <div
                    key={vid}
                    className="card-video"
                    style={isDraft ? { border: '1.5px dashed #f59e0b', background: '#fffdf5' } : undefined}
                  >
                    <div className="video-thumb-wrap" onClick={openPlayer}>
                      {isDraft ? (
                        <span
                          style={{
                            position: 'absolute',
                            top: 10,
                            left: 10,
                            background: '#fef3c7',
                            color: '#92400e',
                            border: '1px solid #f59e0b',
                            fontSize: 11,
                            fontWeight: 800,
                            padding: '3px 8px',
                            borderRadius: 999,
                            zIndex: 2,
                          }}
                        >
                          🟡 DRAFT
                        </span>
                      ) : (
                        mcqCount > 0 && (
                          <span
                            style={{
                              position: 'absolute',
                              top: 10,
                              left: 10,
                              background: '#ecfdf5',
                              color: '#047857',
                              border: '1px solid #a7f3d0',
                              fontSize: 11,
                              fontWeight: 800,
                              padding: '3px 8px',
                              borderRadius: 999,
                              zIndex: 2,
                            }}
                          >
                            📝 {mcqCount} MCQ{mcqCount > 1 ? 's' : ''}
                          </span>
                        )
                      )}
                      <img src={thumb} alt={title} className="video-thumb-img" onError={handleVideoThumbFallback} />
                      <div className="play-overlay">
                        <div className="play-btn-circle">&#9658;</div>
                      </div>
                    </div>

                    <div className="video-content">
                      <div>
                        <div className="video-title" title={title}>
                          {title}
                        </div>
                        {ownerParts.length > 0 && (
                          <div style={{ fontSize: 11.5, color: '#047857', fontWeight: 700, marginBottom: 4 }}>
                            {ownerParts.join(' · ')}
                          </div>
                        )}
                        {isDraft && (
                          <div style={{ fontSize: 11.5, color: '#b45309', fontWeight: 700, marginBottom: 8 }}>
                            🔒 Add MCQs to publish for students
                          </div>
                        )}
                      </div>

                      <div className="video-card-footer" style={{ flexWrap: 'wrap', gap: 6 }}>
                        <button type="button" className="btn-watch" onClick={openPlayer}>
                          <span>▶</span> Watch
                        </button>

                        {canManageMcqs ? (
                          <>
                            <button
                              type="button"
                              className="btn-watch"
                              style={{ background: isDraft ? '#f59e0b' : '#4f46e5', color: '#fff' }}
                              onClick={() => setMcqModal({ videoId: vid, title })}
                            >
                              {isDraft ? '➕ Add MCQs (Draft)' : `📝 MCQs (${mcqCount})`}
                            </button>
                            {(role === 'admin' || role === 'Superadmin') && mcqCount > 0 && (
                              <button
                                type="button"
                                className="btn-watch"
                                style={{
                                  background: '#fee2e2',
                                  color: '#b91c1c',
                                  border: '1px solid #fecaca',
                                }}
                                title="Delete all MCQs for this video"
                                onClick={() => handleDeleteAllVideoMcqs(v)}
                              >
                                🗑️ Delete MCQs
                              </button>
                            )}
                          </>
                        ) : (
                          canTakeQuiz &&
                          mcqCount > 0 && (
                            <button
                              type="button"
                              className="btn-watch"
                              style={{ background: '#4f46e5', color: '#fff' }}
                              onClick={() => setMcqModal({ videoId: vid, title })}
                            >
                              📝 Quiz ({mcqCount})
                            </button>
                          )
                        )}

                        {canEditThisVideo && (
                          <div className="card-actions">
                            <button
                              type="button"
                              className="action-btn"
                              title="Edit video"
                              onClick={() =>
                                setVideoModal({
                                  videoId: vid,
                                  title,
                                  videoUrl: url,
                                  thumbnailUrl: v.thumbnail_url || '',
                                })
                              }
                            >
                              ✏️
                            </button>
                            <button
                              type="button"
                              className="action-btn btn-move"
                              title="Move video to another folder"
                              onClick={() => setMoveModal({ type: 'video', itemId: vid, itemName: title })}
                            >
                              📦
                            </button>
                            <button
                              type="button"
                              className="action-btn btn-delete"
                              title="Delete video"
                              onClick={() => handleDeleteVideo(v)}
                            >
                              🗑️
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {!loading && emptyInfo && (
          <div className="empty-state">
            <div style={{ fontSize: 36, marginBottom: 8 }}>📁</div>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{emptyInfo.title}</h3>
            <p>{emptyInfo.desc}</p>
          </div>
        )}
      </div>}

      <VideoWatchModal
        video={watchVideo}
        onClose={() => setWatchVideo(null)}
        onOpenMcq={(vid, title) => setMcqModal({ videoId: vid, title })}
      />
      <FolderFormModal
        modalState={folderModal}
        currentFolderId={currentFolderId}
        onClose={() => setFolderModal(null)}
        onSaved={refreshCurrentView}
      />
      <VideoFormModal
        modalState={videoModal}
        currentFolderId={currentFolderId}
        onClose={() => setVideoModal(null)}
        onSaved={refreshCurrentView}
        onOpenMcq={(vid, title) => setMcqModal({ videoId: vid, title })}
      />
      <McqModal
        modalState={mcqModal}
        onClose={() => setMcqModal(null)}
        onChanged={refreshCurrentView}
      />
      <MoveModal
        modalState={moveModal}
        onClose={() => setMoveModal(null)}
        onMoved={refreshCurrentView}
      />
    </div>
  );
}
