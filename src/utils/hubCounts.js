function cleanName(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Returns the deduplicated list of valid account names that `targetName` has Hubbed (following).
 */
export function getUserHubbingNames(targetName, state) {
  const name = cleanName(targetName);
  if (!name || !state) return [];

  const currentUserName = cleanName(state.currentUser?.name);
  const followedAuthors = state.followedAuthors || {};
  const hubbedByUsers = Array.isArray(state.hubbedByUsers) ? state.hubbedByUsers : [];
  const hubRelationships = Array.isArray(state.hubRelationships) ? state.hubRelationships : [];

  const set = new Set();

  if (currentUserName && name.toLowerCase() === currentUserName.toLowerCase()) {
    Object.entries(followedAuthors).forEach(([target, isActive]) => {
      const clean = cleanName(target);
      if (isActive && clean && clean.toLowerCase() !== name.toLowerCase()) {
        set.add(clean);
      }
    });
  } else {
    // If this user has Hubbed the current user, include currentUserName
    if (
      currentUserName &&
      hubbedByUsers.some((u) => cleanName(u).toLowerCase() === name.toLowerCase()) &&
      currentUserName.toLowerCase() !== name.toLowerCase()
    ) {
      set.add(currentUserName);
    }
  }

  // Include any explicit relationship edges where from === targetName
  hubRelationships.forEach((rel) => {
    const from = cleanName(rel?.from);
    const to = cleanName(rel?.to);
    if (from.toLowerCase() === name.toLowerCase() && to && to.toLowerCase() !== name.toLowerCase()) {
      set.add(to);
    }
  });

  return Array.from(set);
}

/**
 * Returns the deduplicated list of valid account names who have Hubbed `targetName` (followers / Hubbers).
 */
export function getUserHubbedByNames(targetName, state) {
  const name = cleanName(targetName);
  if (!name || !state) return [];

  const currentUserName = cleanName(state.currentUser?.name);
  const followedAuthors = state.followedAuthors || {};
  const hubbedByUsers = Array.isArray(state.hubbedByUsers) ? state.hubbedByUsers : [];
  const hubRelationships = Array.isArray(state.hubRelationships) ? state.hubRelationships : [];

  const set = new Set();

  if (currentUserName && name.toLowerCase() === currentUserName.toLowerCase()) {
    hubbedByUsers.forEach((u) => {
      const clean = cleanName(u);
      if (clean && clean.toLowerCase() !== name.toLowerCase()) {
        set.add(clean);
      }
    });
  } else {
    // If current user has Hubbed targetName, include currentUserName
    const isHubbedByCurrent = Object.entries(followedAuthors).some(
      ([target, isActive]) => isActive && cleanName(target).toLowerCase() === name.toLowerCase()
    );
    if (isHubbedByCurrent && currentUserName && currentUserName.toLowerCase() !== name.toLowerCase()) {
      set.add(currentUserName);
    }
  }

  // Include any explicit relationship edges where to === targetName
  hubRelationships.forEach((rel) => {
    const from = cleanName(rel?.from);
    const to = cleanName(rel?.to);
    if (to.toLowerCase() === name.toLowerCase() && from && from.toLowerCase() !== name.toLowerCase()) {
      set.add(from);
    }
  });

  return Array.from(set);
}

export function getDynamicHubCount(targetName, state) {
  return getUserHubbingNames(targetName, state).length;
}

export function getDynamicHubberCount(targetName, state) {
  return getUserHubbedByNames(targetName, state).length;
}
