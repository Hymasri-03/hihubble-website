import { useState } from 'react';
import {
  Bell,
  BellRing,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  MessageCircle,
  Radio,
  Share2,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import { concertService } from '@/services';
import { useAppStore, useToastStore } from '@/store';
import { AdaptiveModal, Avatar, Badge, Button } from '@/components/ui';

export function ConcertDetailModal({
  concert,
  existingBooking = null,
  participants = [],
  isReminded = false,
  isSaved = false,
  onClose,
  onShare,
  onToggleReminder,
  onToggleSave,
  onJoinConcert,
  onManageParticipants,
  onOpenPrivateChat,
}) {
  const showToast = useToastStore((s) => s.showToast);
  const session = useAppStore((s) => s.session);

  const [bookingBusy, setBookingBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  if (!concert) return null;

  const totalSlots = Math.max(0, Number(concert.totalSlots) || 0);
  const bookedSlots = Math.max(0, Number(concert.bookedSlots) || 0);
  const remainingSlots = Math.max(0, totalSlots - bookedSlots);
  const fillPercent = totalSlots > 0 ? Math.min(100, Math.round((bookedSlots / totalSlots) * 100)) : 0;
  const isBooked = Boolean(existingBooking && existingBooking.status !== 'cancelled');
  const isFull = remainingSlots <= 0;

  const handleBookSlot = async () => {
    if (bookingBusy || isBooked) return;
    if (!session || session.isGuest) {
      showToast('Guest mode is read-only', 'error', 'Sign in to book a virtual concert slot.');
      return;
    }
    setBookingBusy(true);
    try {
      const booking = await concertService.bookSlot(concert.id);
      showToast(
        'Virtual slot booked!',
        'success',
        `Slot ${booking.slotCode} confirmed. You’ll be notified before it starts.`
      );
    } catch (err) {
      showToast(err?.message || 'Could not book virtual slot', 'error');
    } finally {
      setBookingBusy(false);
    }
  };

  const handleCancelSlot = async () => {
    if (!existingBooking || cancelling) return;
    setCancelling(true);
    try {
      await concertService.cancelSlot(existingBooking.id);
      showToast('Slot booking cancelled', 'info', 'Your slot has been released.');
    } catch {
      showToast('Could not cancel slot', 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <AdaptiveModal
      open={Boolean(concert)}
      onClose={onClose}
      staticMode
      title="Virtual Concert Details"
      maxWidthClass="max-w-xl"
    >
      <div className="space-y-4">
        {/* Hero Poster Banner */}
        <div className="relative h-48 w-full overflow-hidden rounded-2xl border border-hubble-purpleBorder/80 bg-[#140E33] dark:border-cosmic-border sm:h-56">
          <img
            src={concert.poster}
            alt={concert.title}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#140C2C]/95 via-[#140C2C]/35 to-transparent" />

          <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
            {concert.status === 'live' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-hubble-primary px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                <span className="h-2 w-2 rounded-full bg-white" />
                LIVE NOW
              </span>
            ) : (
              <Badge variant="purple">Upcoming Virtual</Badge>
            )}
            <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              <Globe className="h-3 w-3 text-cosmic-accent" />
              Online Only
            </span>
          </div>

          <div className="absolute right-3 top-3 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleSave?.(concert)}
              aria-label={isSaved ? 'Remove concert from Saved' : 'Save concert'}
              className={`focus-ring flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition-colors ${
                isSaved
                  ? 'bg-hubble-primary text-white shadow-hubble-sm'
                  : 'bg-black/55 text-white hover:bg-black/75'
              }`}
            >
              <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={() => onToggleReminder?.(concert)}
              aria-label={isReminded ? 'Disable pre-concert reminder' : 'Notify me before concert starts'}
              className={`focus-ring flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition-colors ${
                isReminded
                  ? 'bg-hubble-primary text-white shadow-hubble-sm'
                  : 'bg-black/55 text-white hover:bg-black/75'
              }`}
            >
              {isReminded ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onShare?.(concert)}
              aria-label="Share virtual concert with Hubbers"
              className="focus-ring flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/75"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>

          <div className="absolute bottom-3 left-3.5 right-3.5">
            <h3 className="font-display text-xl font-bold leading-tight text-white">
              {concert.title}
            </h3>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Avatar src={concert.artistAvatar} name={concert.artist} size="xs" ring />
                <span className="text-xs font-semibold text-white/95">{concert.artist}</span>
                <span className="text-xs text-white/70">{concert.artistHandle}</span>
              </div>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                {concert.category}
              </span>
            </div>
          </div>
        </div>

        {/* Date, Time & Online Stage Grid */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-inputBg p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-hubble-primary dark:text-cosmic-accent">
              <Calendar className="h-3.5 w-3.5" />
              DATE
            </div>
            <p className="mt-1 text-xs font-bold text-hubble-textPrimary dark:text-white">
              {concert.date}
            </p>
          </div>
          <div className="rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-inputBg p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-hubble-primary dark:text-cosmic-accent">
              <Clock className="h-3.5 w-3.5" />
              TIME
            </div>
            <p className="mt-1 text-xs font-bold text-hubble-textPrimary dark:text-white">
              {concert.time}
            </p>
          </div>
          <div className="rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-inputBg p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-hubble-primary dark:text-cosmic-accent">
              <Radio className="h-3.5 w-3.5" />
              FORMAT
            </div>
            <p className="mt-1 truncate text-xs font-bold text-hubble-textPrimary dark:text-white">
              Virtual · Audio &amp; Video
            </p>
            <p className="truncate text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
              Free Online Slot Access
            </p>
          </div>
        </div>

        {/* Slot Availability Breakdown (Available / Booked / Remaining) */}
        <div className="rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-purpleBg/50 p-3.5 dark:border-cosmic-border dark:bg-cosmic-elevated/60">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold text-hubble-textPrimary dark:text-white">
              <Users className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
              Virtual Slot Availability
            </span>
            <span className="text-[11px] font-bold text-hubble-primary dark:text-cosmic-accent">
              {fillPercent}% filled
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-white p-2 dark:bg-cosmic-surface">
              <p className="font-display text-base font-bold text-hubble-textPrimary dark:text-white">
                {totalSlots}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wide text-hubble-textMuted dark:text-cosmic-muted">
                Available Slots
              </p>
            </div>
            <div className="rounded-xl bg-white p-2 dark:bg-cosmic-surface">
              <p className="font-display text-base font-bold text-hubble-primary dark:text-cosmic-accent">
                {bookedSlots}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wide text-hubble-textMuted dark:text-cosmic-muted">
                Booked Slots
              </p>
            </div>
            <div className="rounded-xl bg-white p-2 dark:bg-cosmic-surface">
              <p
                className={`font-display text-base font-bold ${
                  remainingSlots <= 25 ? 'text-hubble-accentPink' : 'text-hubble-success'
                }`}
              >
                {remainingSlots}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wide text-hubble-textMuted dark:text-cosmic-muted">
                Remaining
              </p>
            </div>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-hubble-purpleBorder/70 dark:bg-cosmic-border">
            <div
              className="h-full rounded-full bg-hubble-gradient transition-all duration-300"
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        {/* Confirmed Slot Banner (when user already booked — prevents duplicate booking) */}
        {isBooked && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-hubble-success/40 bg-hubble-success/10 px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-hubble-success" />
              <div>
                <p className="text-xs font-bold text-hubble-textPrimary dark:text-white">
                  Your Virtual Slot is Confirmed ({existingBooking.slotCode})
                </p>
                <p className="text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                  1 slot per Hubber · Pre-concert reminder is enabled
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancelSlot}
              className="focus-ring inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-hubble-error hover:bg-hubble-error/10 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {cancelling ? 'Cancelling...' : 'Cancel Slot'}
            </button>
          </div>
        )}

        {/* Invited & Accepted Participants Summary */}
        <div className="rounded-2xl border border-hubble-purpleBorder/80 bg-hubble-inputBg p-3.5 dark:border-cosmic-border dark:bg-cosmic-elevated/55">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-hubble-textPrimary dark:text-white">
                <Users className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
                Concert Participants ({participants.length})
              </p>
              <p className="mt-0.5 text-[11px] text-hubble-textMuted dark:text-cosmic-muted">
                {participants.length === 0
                  ? 'Invite Hubbers to join this virtual concert with you'
                  : `${participants.filter((p) => p.status === 'accepted').length} accepted · ${
                      participants.filter((p) => p.status !== 'accepted').length
                    } invited`}
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<UserPlus className="h-3.5 w-3.5" />}
              onClick={() => onManageParticipants?.(concert, participants.length > 0 ? 'participants' : 'invite')}
            >
              {participants.length > 0 ? 'Manage Access' : 'Add Participants'}
            </Button>
          </div>

          {participants.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {participants.map((person) => (
                <div
                  key={person.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-hubble-purpleBorder/80 bg-white py-0.5 pl-0.5 pr-1.5 text-[11px] font-semibold text-hubble-textPrimary dark:border-cosmic-border dark:bg-cosmic-surface dark:text-white"
                >
                  <Avatar src={person.avatar} name={person.name} size="xs" />
                  <span className="max-w-[96px] truncate">{person.name}</span>
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      person.status === 'accepted' ? 'bg-hubble-success' : 'bg-hubble-primary'
                    }`}
                    title={person.status === 'accepted' ? 'Accepted' : 'Invited'}
                  />
                  {onOpenPrivateChat && (
                    <button
                      type="button"
                      onClick={() => onOpenPrivateChat(person, concert.title)}
                      aria-label={`Chat privately with ${person.name}`}
                      title={`Private chat with ${person.name}`}
                      className="focus-ring inline-flex items-center gap-0.5 rounded-full bg-hubble-purpleBg px-1.5 py-0.5 text-[10px] font-bold text-hubble-primary transition-colors hover:bg-hubble-primary hover:text-white dark:bg-cosmic-elevated dark:text-cosmic-accent dark:hover:bg-hubble-primary dark:hover:text-white"
                    >
                      <MessageCircle className="h-3 w-3" />
                      Chat
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Description */}
        <div>
          <h4 className="font-display text-sm font-bold text-hubble-textPrimary dark:text-white">
            Event Description
          </h4>
          <p className="mt-1 text-sm leading-relaxed text-hubble-textBody dark:text-cosmic-muted">
            {concert.description}
          </p>
        </div>

        {/* Highlights */}
        {concert.highlights?.length > 0 && (
          <div className="rounded-2xl border border-hubble-purpleBorder/70 bg-hubble-purpleBg/40 p-3 dark:border-cosmic-border dark:bg-cosmic-elevated/50">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-hubble-textPrimary dark:text-white">
              <Sparkles className="h-3.5 w-3.5 text-hubble-primary dark:text-cosmic-accent" />
              What to Expect Online
            </p>
            <ul className="space-y-1">
              {concert.highlights.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-xs text-hubble-textBody dark:text-cosmic-muted"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-hubble-primary dark:bg-cosmic-accent" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Footer Actions: Book Slot (if not booked) / Join Concert */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-hubble-purpleBorder/60 pt-3 dark:border-cosmic-border">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Share2 className="h-3.5 w-3.5" />}
            onClick={() => onShare?.(concert)}
          >
            Share with Hubbers
          </Button>

          <div className="flex items-center gap-2">
            {!isBooked ? (
              <Button
                loading={bookingBusy}
                disabled={isFull}
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
                onClick={handleBookSlot}
              >
                {isFull ? 'Slots Full' : 'Book Free Slot'}
              </Button>
            ) : (
              <Button
                leftIcon={<Video className="h-4 w-4" />}
                onClick={() => onJoinConcert?.(concert)}
              >
                Join Concert
              </Button>
            )}
          </div>
        </div>
      </div>
    </AdaptiveModal>
  );
}
