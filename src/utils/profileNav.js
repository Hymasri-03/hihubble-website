export function resolveUserProfileId(
  { id, name, handle, isUserCreated } = {},
  userDirectory = {},
  currentUser = null
) {
  if (isUserCreated && currentUser?.id) return currentUser.id;
  if (id) {
    const byId = Object.values(userDirectory).find(
      (u) => (u?.id || '').toLowerCase() === String(id).toLowerCase()
    );
    if (byId?.id) return byId.id;
    if (currentUser?.id && currentUser.id.toLowerCase() === String(id).toLowerCase()) {
      return currentUser.id;
    }
  }
  if (name) {
    if (currentUser?.name && currentUser.name.toLowerCase() === name.toLowerCase()) {
      return currentUser.id;
    }
    const exact = userDirectory[name];
    if (exact?.id) return exact.id;
    const byName = Object.values(userDirectory).find(
      (u) => (u?.name || '').toLowerCase() === name.toLowerCase()
    );
    if (byName?.id) return byName.id;
  }
  if (handle) {
    const clean = String(handle).replace(/^@/, '').toLowerCase();
    if (
      currentUser?.handle &&
      currentUser.handle.replace(/^@/, '').toLowerCase() === clean
    ) {
      return currentUser.id;
    }
    const byHandle = Object.values(userDirectory).find(
      (u) => (u?.handle || '').replace(/^@/, '').toLowerCase() === clean
    );
    if (byHandle?.id) return byHandle.id;
  }
  return id || name || handle || '';
}

export function getUserProfilePath(target, userDirectory, currentUser) {
  const resolved = resolveUserProfileId(target, userDirectory, currentUser);
  return resolved ? `/profile/${encodeURIComponent(resolved)}` : '/search';
}
