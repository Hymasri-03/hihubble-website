import { Plus } from 'lucide-react';
import { Avatar } from '@/components/ui';
import { useAppStore } from '@/store';

const EMPTY_OBJECT = Object.freeze({});

export function StoriesBar({ storyGroups = [], onAddStory, onSelectGroup }) {
  const currentUser = useAppStore((s) => s.currentUser);
  const rawViewedStoryIds = useAppStore((s) => s.viewedStoryIds);
  const viewedStoryIds = rawViewedStoryIds || EMPTY_OBJECT;

  const safeGroups = Array.isArray(storyGroups) ? storyGroups : [];
  const userGroup = safeGroups.find((g) => g?.isCurrentUser);
  const otherGroups = safeGroups.filter((g) => g && !g.isCurrentUser);

  return (
    <section
      aria-label="Stories"
      className="hubble-card px-4 py-3.5"
    >
      <div className="flex items-center gap-3.5 overflow-x-auto pb-0.5 scrollbar-none">
        {/* Your Story Circle */}
        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (userGroup && userGroup.stories.length > 0) {
                  onSelectGroup(userGroup);
                } else {
                  onAddStory();
                }
              }}
              aria-label={userGroup ? 'View your story' : 'Add your story'}
              className="focus-ring rounded-2xl"
            >
              <Avatar
                src={currentUser.avatarUrl}
                name={currentUser.name}
                size="lg"
                shape="rounded-square"
                ring={Boolean(userGroup && userGroup.stories.length > 0)}
              />
            </button>
            <button
              type="button"
              onClick={onAddStory}
              aria-label="Add Story with Music"
              className="focus-ring absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-hubble-gradient text-white shadow-hubble-sm ring-2 ring-white dark:ring-cosmic-surface"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
          <span className="max-w-[68px] truncate text-[11px] font-semibold text-hubble-textPrimary dark:text-cosmic-accent">
            Your Story
          </span>
        </div>

        {/* Friends' Stories */}
        {otherGroups.map((group) => {
          const allViewed = group.stories.every((s) => Boolean(viewedStoryIds[s.id]));
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => onSelectGroup(group)}
              className="focus-ring flex shrink-0 flex-col items-center gap-1.5 rounded-2xl p-0.5"
            >
              <Avatar
                src={group.avatar}
                name={group.name}
                size="lg"
                shape="rounded-square"
                ring={!allViewed}
                className={allViewed ? 'opacity-75 ring-2 ring-hubble-purpleBorder dark:ring-cosmic-border' : ''}
              />
              <span className="max-w-[68px] truncate text-[11px] font-semibold text-hubble-textPrimary dark:text-white">
                {group.name}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
