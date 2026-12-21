function normalizeText(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function normalizeHandle(value) {
  return normalizeText(value).replace(/^@/, '');
}

/**
 * Checks whether a post, comment, or story item belongs to the given user profile.
 */
export function isAuthoredByUser(item, user) {
  if (!item || !user) return false;

  if (item.isUserCreated || item.isCurrentUser) return true;

  const userId = normalizeText(user.id);
  const itemAuthorId = normalizeText(item.authorId);
  if (userId && itemAuthorId && userId === itemAuthorId) return true;

  const userName = normalizeText(user.name);
  const itemName = normalizeText(item.authorName || item.author);
  if (userName && itemName && userName === itemName) return true;

  const userHandle = normalizeHandle(user.handle);
  const itemHandle = normalizeHandle(item.handle || item.authorHandle);
  if (userHandle && itemHandle && userHandle === itemHandle) return true;

  return false;
}

/**
 * Dynamically resolves live author profile details from `currentUser` and `userDirectory`
 * using `authorId` (and `isUserCreated` / name / handle fallback) as the source of truth.
 */
export function resolveLiveAuthor(item, currentUser, userDirectory = {}) {
  if (!item) {
    return {
      id: '',
      name: 'User',
      handle: '@user',
      avatar: '',
      isVerified: false,
    };
  }

  const fallbackName = item.authorName || item.author || 'User';
  const fallbackHandle =
    item.handle ||
    item.authorHandle ||
    `@${fallbackName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
  const fallbackAvatar = item.authorAvatar || item.avatar || '';

  if (currentUser && isAuthoredByUser(item, currentUser)) {
    return {
      id: currentUser.id || item.authorId || '',
      name: currentUser.name || fallbackName,
      handle: currentUser.handle || fallbackHandle,
      avatar: currentUser.avatarUrl || fallbackAvatar,
      isVerified: Boolean(currentUser.isVerified),
    };
  }

  const directoryEntries = Object.values(userDirectory || {});
  const itemAuthorId = normalizeText(item.authorId);
  const itemNameLower = normalizeText(fallbackName);
  const itemHandleClean = normalizeHandle(item.handle || item.authorHandle);

  const matched =
    (itemAuthorId &&
      directoryEntries.find((u) => normalizeText(u?.id) === itemAuthorId)) ||
    (fallbackName && userDirectory?.[fallbackName]) ||
    (itemNameLower &&
      directoryEntries.find((u) => normalizeText(u?.name) === itemNameLower)) ||
    (itemHandleClean &&
      directoryEntries.find((u) => normalizeHandle(u?.handle) === itemHandleClean)) ||
    null;

  if (matched) {
    return {
      id: matched.id || item.authorId || '',
      name: matched.name || fallbackName,
      handle: matched.handle || fallbackHandle,
      avatar: matched.avatar || matched.avatarUrl || fallbackAvatar,
      isVerified: Boolean(matched.isVerified ?? item.isVerified),
    };
  }

  return {
    id: item.authorId || '',
    name: fallbackName,
    handle: fallbackHandle,
    avatar: fallbackAvatar,
    isVerified: Boolean(item.isVerified),
  };
}
