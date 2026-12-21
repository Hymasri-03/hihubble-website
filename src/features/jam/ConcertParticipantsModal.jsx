import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  MessageSquare,
  Mic,
  Search,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { concertService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { AdaptiveModal, Avatar, Badge, Button, Input } from '@/components/ui';

const EMPTY_ARRAY = Object.freeze([]);
const EMPTY_OBJECT = Object.freeze({});

const ROLE_OPTIONS = [
  { id: 'listener', label: 'Listener' },
  { id: 'co-host', label: 'Co-Host' },
  { id: 'restricted', label: 'Restricted' },
];

const ROLE_DEFAULT_PERMS = {
  listener: { canChat: true, canSpeak: false, canInvite: false },
  'co-host': { canChat: true, canSpeak: true, canInvite: true },
  restricted: { canChat: false, canSpeak: false, canInvite: false },
};

export function ConcertParticipantsModal({
  concert,
  onClose,
  onOpenConcertScreen,
  onOpenPrivateChat,
}) {
  const showToast = useToastStore((s) => s.showToast);

  const session = useAppStore((s) => s.session);
  const currentUser = useAppStore((s) => s.currentUser);
  const followedAuthorsRaw = useAppStore((s) => s.followedAuthors);
  const hubbedByUsersRaw = useAppStore((s) => s.hubbedByUsers);
  const userDirectoryRaw = useAppStore((s) => s.userDirectory);
  const chatsRaw = useAppStore((s) => s.chats);
  const concertParticipantsRaw = useAppStore((s) => s.concertParticipants);

  const followedAuthors = followedAuthorsRaw || EMPTY_OBJECT;
  const hubbedByUsers = hubbedByUsersRaw || EMPTY_ARRAY;
  const userDirectory = userDirectoryRaw || EMPTY_OBJECT;
  const chats = chatsRaw || EMPTY_ARRAY;
  const concertParticipants = concertParticipantsRaw || EMPTY_OBJECT;

  const [query, setQuery] = useState('');
  const [selectedKeys, setSelectedKeys] = useState({});
  const [inviteRole, setInviteRole] = useState('listener');

  useEffect(() => {
    if (!concert) return;
    setQuery('');
    setSelectedKeys({});
    setInviteRole('listener');
  }, [concert]);

  const participants = useMemo(
    () => (concert ? concertParticipants[concert.id] || [] : []),
    [concert, concertParticipants]
  );

  const existingParticipantKeys = useMemo(() => {
    const set = new Set();
    participants.forEach((p) => {
      if (p.handle) set.add(p.handle.toLowerCase());
      if (p.name) set.add(p.name.toLowerCase());
    });
    return set;
  }, [participants]);

  // Display ALL available Hubbers across connections, directory & chats (deduplicated)
  const allHubbers = useMemo(() => {
    const map = new Map();
    const selfName = (currentUser?.name || '').trim().toLowerCase();
    const selfHandle = (currentUser?.handle || '').trim().toLowerCase();

    const addHubber = (name, relationLabel, recordOverride) => {
      if (!name || typeof name !== 'string') return;
      const cleanName = name.trim();
      if (!cleanName) return;
      const key = cleanName.toLowerCase();
      if (key === selfName || map.has(key)) return;

      const record = recordOverride || userDirectory[cleanName];
      const handle =
        record?.handle || `@${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
      if (handle.toLowerCase() === selfHandle) return;

      const matchingChat = chats.find(
        (c) => !c.isGroup && c.name?.toLowerCase() === key
      );

      map.set(key, {
        key,
        name: cleanName,
        handle,
        avatar: matchingChat?.avatar || record?.avatar || '',
        chatId: matchingChat?.id || null,
        relation: relationLabel,
      });
    };

    // 1. People you follow (Hubbers)
    Object.keys(followedAuthors)
      .filter((name) => Boolean(followedAuthors[name]))
      .forEach((name) => addHubber(name, 'Hubber'));

    // 2. People who follow you (Hubbing)
    hubbedByUsers.forEach((name) => addHubber(name, 'Hubbing'));

    // 3. Direct message connections
    chats
      .filter((c) => !c.isGroup && c.name)
      .forEach((c) => addHubber(c.name, 'Connection'));

    // 4. All remaining Hubbers in the directory
    Object.entries(userDirectory).forEach(([name, record]) => {
      addHubber(name, 'Hubber', record);
    });

    return Array.from(map.values());
  }, [followedAuthors, hubbedByUsers, userDirectory, chats, currentUser?.name, currentUser?.handle]);

  const filteredHubbers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allHubbers;
    return allHubbers.filter(
      (person) =>
        person.name.toLowerCase().includes(q) || person.handle.toLowerCase().includes(q)
    );
  }, [allHubbers, query]);

  const selectedPeople = useMemo(
    () => allHubbers.filter((c) => Boolean(selectedKeys[c.key])),
    [allHubbers, selectedKeys]
  );

  if (!concert) return null;

  const isAlreadyAdded = (person) =>
    existingParticipantKeys.has(person.name.toLowerCase()) ||
    existingParticipantKeys.has(person.handle.toLowerCase());

  const selectableFiltered = filteredHubbers.filter((p) => !isAlreadyAdded(p));

  const toggleSelect = (person) => {
    if (isAlreadyAdded(person)) return;
    setSelectedKeys((prev) => ({
      ...prev,
      [person.key]: !prev[person.key],
    }));
  };

  const handleSelectAll = () => {
    const next = { ...selectedKeys };
    selectableFiltered.forEach((p) => {
      next[p.key] = true;
    });
    setSelectedKeys(next);
  };

  const handleAddSelected = async () => {
    if (selectedPeople.length === 0) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to add participants.');
      return;
    }

    try {
      const added = await concertService.inviteParticipants(concert.id, selectedPeople, {
        role: inviteRole,
        permissions: ROLE_DEFAULT_PERMS[inviteRole] || ROLE_DEFAULT_PERMS.listener,
      });
      setSelectedKeys({});
      if (added.length > 0) {
        showToast(
          added.length === 1
            ? `Added ${added[0].name} to ${concert.title}`
            : `Added ${added.length} participants to ${concert.title}`,
          'success'
        );
      }
    } catch (err) {
      showToast(err?.message || 'Could not add participants', 'error');
    }
  };

  const handleRoleChange = async (participant, nextRole) => {
    try {
      await concertService.updateParticipantPermissions(concert.id, participant.id, {
        role: nextRole,
        permissions: ROLE_DEFAULT_PERMS[nextRole] || ROLE_DEFAULT_PERMS.listener,
      });
    } catch {
      showToast('Could not update access level', 'error');
    }
  };

  const handleTogglePermission = async (participant, permKey) => {
    const currentPerms = participant.permissions || ROLE_DEFAULT_PERMS.listener;
    try {
      await concertService.updateParticipantPermissions(concert.id, participant.id, {
        permissions: { [permKey]: !currentPerms[permKey] },
      });
    } catch {
      showToast('Could not update permission', 'error');
    }
  };

  const handleRemoveParticipant = async (participant) => {
    try {
      await concertService.removeParticipant(concert.id, participant.id);
      showToast(`Removed ${participant.name} from participants`, 'info');
    } catch {
      showToast('Could not remove participant', 'error');
    }
  };

  return (
    <AdaptiveModal
      open={Boolean(concert)}
      onClose={onClose}
      staticMode
      zIndexClass="z-[60]"
      title="Add Participants"
      subtitle="Select Hubbers to add and manage concert access & permissions"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Static Concert Summary */}
        <div className="flex items-center gap-3 rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/50 p-2.5 dark:border-cosmic-border dark:bg-cosmic-elevated/70">
          <img
            src={concert.poster}
            alt={concert.title}
            className="h-12 w-12 shrink-0 rounded-xl object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-sm font-bold text-hubble-textPrimary dark:text-white">
              {concert.title}
            </p>
            <p className="truncate text-xs text-hubble-textMuted dark:text-cosmic-muted">
              {concert.artist} · {concert.date} · {concert.time}
            </p>
          </div>
          <Badge variant="purple">{participants.length} Added</Badge>
        </div>

        {/* Immediate Selected Participants Display (updates instantaneously on tap) */}
        <div className="rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-inputBg p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-hubble-textPrimary dark:text-white">
              Selected Participants ({selectedPeople.length})
            </span>

            <div className="flex items-center gap-1.5">
              {ROLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setInviteRole(opt.id)}
                  className={`focus-ring rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    inviteRole === opt.id
                      ? 'bg-hubble-primary text-white'
                      : 'bg-white text-hubble-textMuted hover:text-hubble-textPrimary dark:bg-cosmic-surface dark:text-cosmic-muted'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {selectedPeople.length === 0 ? (
            <p className="mt-2 text-xs text-hubble-textMuted dark:text-cosmic-muted">
              Tap Hubbers below to select multiple participants. Selected people appear here immediately.
            </p>
          ) : (
            <div className="mt-2.5 space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {selectedPeople.map((person) => (
                  <span
                    key={person.key}
                    className="inline-flex items-center gap-1.5 rounded-full border border-hubble-primary/40 bg-white py-1 pl-1 pr-2 text-xs font-semibold text-hubble-textPrimary dark:border-cosmic-accent/50 dark:bg-cosmic-surface dark:text-white"
                  >
                    <Avatar src={person.avatar} name={person.name} size="xs" />
                    <span className="max-w-[120px] truncate">{person.name}</span>
                    <button
                      type="button"
                      onClick={() => toggleSelect(person)}
                      aria-label={`Deselect ${person.name}`}
                      className="focus-ring rounded-full p-0.5 text-hubble-textMuted hover:bg-hubble-purpleBg hover:text-hubble-primary dark:text-cosmic-muted"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-hubble-purpleBorder/60 pt-2 dark:border-cosmic-border">
                <button
                  type="button"
                  onClick={() => setSelectedKeys({})}
                  className="focus-ring rounded text-xs font-bold text-hubble-textMuted hover:text-hubble-primary dark:text-cosmic-muted"
                >
                  Clear Selection
                </button>
                <Button
                  size="sm"
                  leftIcon={<UserPlus className="h-3.5 w-3.5" />}
                  onClick={handleAddSelected}
                >
                  Add Participants ({selectedPeople.length})
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* All Available Hubbers Selector */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-hubble-textPrimary dark:text-white">
              <Users className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
              All Available Hubbers ({filteredHubbers.length})
            </p>
            {selectableFiltered.length > 1 && (
              <button
                type="button"
                onClick={handleSelectAll}
                className="focus-ring rounded text-xs font-bold text-hubble-primary hover:underline dark:text-cosmic-accent"
              >
                Select All
              </button>
            )}
          </div>

          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Hubbers by name or handle..."
            leftIcon={<Search className="h-4 w-4" />}
            aria-label="Search all available Hubbers"
          />

          {filteredHubbers.length === 0 ? (
            <p className="py-4 text-center text-xs text-hubble-textMuted dark:text-cosmic-muted">
              No matching Hubbers found.
            </p>
          ) : (
            <ul className="max-h-52 space-y-1.5 overflow-y-auto overscroll-contain pr-1">
              {filteredHubbers.map((person) => {
                const alreadyAdded = isAlreadyAdded(person);
                const isSelected = Boolean(selectedKeys[person.key]);

                return (
                  <li key={person.key}>
                    <button
                      type="button"
                      disabled={alreadyAdded}
                      onClick={() => toggleSelect(person)}
                      className={`focus-ring flex w-full items-center justify-between gap-3 rounded-2xl border px-3 py-2 text-left ${
                        alreadyAdded
                          ? 'border-hubble-purpleBorder/50 bg-hubble-purpleBg/40 opacity-75 dark:border-cosmic-border dark:bg-cosmic-elevated/40'
                          : isSelected
                            ? 'border-hubble-primary bg-hubble-purpleSoft/70 dark:border-cosmic-accent dark:bg-cosmic-elevated'
                            : 'border-hubble-purpleBorder/70 bg-white hover:bg-hubble-purpleBg/45 dark:border-cosmic-border dark:bg-cosmic-surfaceAlt dark:hover:bg-cosmic-elevated/70'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar
                          src={person.avatar}
                          name={person.name}
                          size="sm"
                          shape="rounded-square"
                          ring={isSelected}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                            {person.name}
                          </p>
                          <p className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                            {person.handle} · {person.relation}
                          </p>
                        </div>
                      </div>

                      {alreadyAdded ? (
                        <Badge variant="purple">Added</Badge>
                      ) : (
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            isSelected
                              ? 'border-hubble-primary bg-hubble-primary text-white'
                              : 'border-hubble-purpleBorder bg-white dark:border-cosmic-border dark:bg-cosmic-surface'
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Concert Participants List — Always Visible After Adding Members */}
        <div className="space-y-2.5 border-t border-hubble-purpleBorder/70 pt-3.5 dark:border-cosmic-border">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-hubble-textPrimary dark:text-white">
              <Shield className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
              Concert Participants ({participants.length})
            </p>
            {onOpenConcertScreen && participants.length > 0 ? (
              <Button
                size="sm"
                onClick={() => {
                  onClose();
                  onOpenConcertScreen(concert);
                }}
              >
                Open Concert Screen
              </Button>
            ) : (
              <span className="text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                Access &amp; Permissions
              </span>
            )}
          </div>

          {participants.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-hubble-purpleBorder py-4 text-center text-xs text-hubble-textMuted dark:border-cosmic-border dark:text-cosmic-muted">
              No participants added yet. Select Hubbers above and click Add Participants.
            </p>
          ) : (
            <ul className="max-h-56 space-y-2 overflow-y-auto overscroll-contain pr-1">
              {participants.map((person) => {
                const role = person.role || 'listener';
                const perms =
                  person.permissions || ROLE_DEFAULT_PERMS[role] || ROLE_DEFAULT_PERMS.listener;

                return (
                  <li
                    key={person.id}
                    className="space-y-2 rounded-2xl border border-hubble-purpleBorder/70 bg-white p-2.5 dark:border-cosmic-border dark:bg-cosmic-surfaceAlt"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar
                          src={person.avatar}
                          name={person.name}
                          size="sm"
                          shape="rounded-square"
                          ring={person.status === 'accepted'}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-hubble-textPrimary dark:text-white">
                              {person.name}
                            </p>
                            <Badge variant={person.status === 'accepted' ? 'success' : 'purple'}>
                              {person.status === 'accepted' ? 'Accepted' : 'Invited'}
                            </Badge>
                          </div>
                          <p className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                            {person.handle}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {onOpenPrivateChat && (
                          <button
                            type="button"
                            onClick={() => onOpenPrivateChat(person, concert.title)}
                            aria-label={`Private chat with ${person.name}`}
                            title={`Chat with ${person.name}`}
                            className="focus-ring inline-flex h-7 items-center gap-1 rounded-lg border border-hubble-purpleBorder bg-hubble-purpleBg px-2 text-[11px] font-bold text-hubble-primary hover:bg-hubble-purpleSoft dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-cosmic-accent"
                          >
                            <MessageSquare className="h-3 w-3" />
                            Chat
                          </button>
                        )}
                        <select
                          aria-label={`Access level for ${person.name}`}
                          value={role}
                          onChange={(e) => handleRoleChange(person, e.target.value)}
                          className="focus-ring h-7 rounded-lg border border-hubble-purpleBorder bg-hubble-inputBg px-2 text-[11px] font-bold text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-elevated dark:text-white"
                        >
                          {ROLE_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => handleRemoveParticipant(person)}
                          aria-label={`Remove ${person.name}`}
                          title="Remove participant"
                          className="focus-ring flex h-7 w-7 items-center justify-center rounded-lg text-hubble-textMuted hover:bg-hubble-purpleBg hover:text-hubble-error dark:text-cosmic-muted dark:hover:bg-cosmic-elevated"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 border-t border-hubble-purpleBorder/50 pt-2 dark:border-cosmic-border/70">
                      <span className="mr-1 text-[10px] font-bold uppercase tracking-wide text-hubble-textMuted dark:text-cosmic-muted">
                        Permissions:
                      </span>
                      <button
                        type="button"
                        onClick={() => handleTogglePermission(person, 'canChat')}
                        className={`focus-ring inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          perms.canChat
                            ? 'border-hubble-primary bg-hubble-primary/10 text-hubble-primary dark:border-cosmic-accent dark:bg-cosmic-accent/15 dark:text-cosmic-accent'
                            : 'border-hubble-purpleBorder/70 bg-transparent text-hubble-textMuted dark:border-cosmic-border dark:text-cosmic-muted'
                        }`}
                      >
                        <MessageSquare className="h-3 w-3" />
                        Chat
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePermission(person, 'canSpeak')}
                        className={`focus-ring inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          perms.canSpeak
                            ? 'border-hubble-primary bg-hubble-primary/10 text-hubble-primary dark:border-cosmic-accent dark:bg-cosmic-accent/15 dark:text-cosmic-accent'
                            : 'border-hubble-purpleBorder/70 bg-transparent text-hubble-textMuted dark:border-cosmic-border dark:text-cosmic-muted'
                        }`}
                      >
                        <Mic className="h-3 w-3" />
                        Speak
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePermission(person, 'canInvite')}
                        className={`focus-ring inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          perms.canInvite
                            ? 'border-hubble-primary bg-hubble-primary/10 text-hubble-primary dark:border-cosmic-accent dark:bg-cosmic-accent/15 dark:text-cosmic-accent'
                            : 'border-hubble-purpleBorder/70 bg-transparent text-hubble-textMuted dark:border-cosmic-border dark:text-cosmic-muted'
                        }`}
                      >
                        <UserPlus className="h-3 w-3" />
                        Invite
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </AdaptiveModal>
  );
}
