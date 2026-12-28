/**
 * Helpers for filtering story viewer lists so the currently logged-in user
 * never appears in another user's story viewers list while preserving all
 * other viewers and accurate view counts.
 */

const normalizeValue = (val) =>
  String(val || '')
    .trim()
    .replace(/^@/, '')
    .toLowerCase();

export function isCurrentUserViewer(viewer, currentUser) {
  if (!viewer || !currentUser) return false;

  if (typeof viewer === 'string') {
    const token = normalizeValue(viewer);
    if (!token) return false;
    return (
      token === normalizeValue(currentUser.id) ||
      token === normalizeValue(currentUser.handle) ||
      token === normalizeValue(currentUser.name)
    );
  }

  const viewerIds = [viewer.id, viewer.uid, viewer.userId]
    .map(normalizeValue)
    .filter(Boolean);
  const currentId = normalizeValue(currentUser.id);
  if (currentId && viewerIds.includes(currentId)) return true;

  const viewerHandle = normalizeValue(viewer.handle || viewer.username);
  const currentHandle = normalizeValue(currentUser.handle);
  if (currentHandle && viewerHandle && viewerHandle === currentHandle) return true;

  const viewerName = normalizeValue(viewer.name || viewer.displayName);
  const currentName = normalizeValue(currentUser.name);
  if (currentName && viewerName && viewerName === currentName) return true;

  return false;
}

export function filterStoryViewers(viewers = [], currentUser = null) {
  if (!Array.isArray(viewers) || viewers.length === 0) return [];

  const seen = new Set();
  const result = [];

  for (const viewer of viewers) {
    if (!viewer) continue;

    // Never show the current user in story viewers lists
    if (isCurrentUserViewer(viewer, currentUser)) {
      continue;
    }

    const dedupeKey =
      normalizeValue(
        typeof viewer === 'string'
          ? viewer
          : viewer.id || viewer.uid || viewer.userId || viewer.handle || viewer.username || viewer.name
      ) || `viewer_${result.length}`;

    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    result.push(viewer);
  }

  return result;
}

export function getStoryViewCount(story, isOwnStory = false, currentUser = null) {
  if (!story) return 0;
  const visibleViewers = filterStoryViewers(story.viewers, currentUser, isOwnStory);
  const storedCount = typeof story.viewsCount === 'number' ? story.viewsCount : 0;
  return Math.max(storedCount, visibleViewers.length);
}
