import { apiRequest } from './api';

export async function fetchHierarchicalFolders({
  includeRoot = true,
  excludeFolderId = null,
  rootOnly = false,
  schoolOnly = !rootOnly,
  scopeSuffix = '',
}) {
  const flags = `${rootOnly ? '&root_only=1' : ''}${schoolOnly ? '&school_only=1' : ''}`;
  const data = await apiRequest(`index.php?action=list_all_folders${flags}${scopeSuffix}`);
  const folderRows = Array.isArray(data.folders) ? data.folders : [];

  const options = [];
  if (includeRoot) {
    options.push({
      value: '0',
      label: '📁 Root Level (parent_folder_id = NULL)',
      path: 'Root Library',
    });
  }

  const folderById = new Map();
  const childrenMap = new Map();

  folderRows.forEach((f) => {
    const id = Number(f.folder_id);
    folderById.set(id, f);
    const pid = f.parent_folder_id ? Number(f.parent_folder_id) : 0;
    if (!childrenMap.has(pid)) childrenMap.set(pid, []);
    childrenMap.get(pid).push(f);
  });

  const rootFolders = folderRows.filter((f) => {
    const pid = f.parent_folder_id ? Number(f.parent_folder_id) : 0;
    return rootOnly ? !pid : !pid || !folderById.has(pid);
  });

  const visited = new Set();

  function walk(folder, ancestorNames) {
    const fid = Number(folder.folder_id);
    if (visited.has(fid)) return;
    if (excludeFolderId !== null && fid === Number(excludeFolderId)) return;
    visited.add(fid);

    const currentPath = [...ancestorNames, folder.folder_name];
    const pathText = folder.full_path
      ? String(folder.full_path)
          .split('/')
          .map((s) => s.trim())
          .join(' / ')
      : currentPath.join(' / ');
    const teacherSuffix = folder.teacher_name ? ` (👨‍🏫 ${folder.teacher_name})` : '';

    options.push({
      value: String(folder.folder_id),
      label: `📁 ${pathText}${teacherSuffix}`,
      path: pathText,
    });

    if (!rootOnly) {
      const children = childrenMap.get(fid) || [];
      children.forEach((child) => walk(child, currentPath));
    }
  }

  rootFolders.forEach((rf) => walk(rf, []));
  return options;
}
