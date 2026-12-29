/** Regular + one-off meetings. Edit here — no visibility flags (public repo). */

export type RegularMeeting = {
  summary: string;
  location?: string;
  durationNote?: string;
  notes?: string;
};

export type OneOffMeeting = {
  id: string;
  title: string;
  when: string;
  location?: string;
  blurb?: string;
};

/**
 * While true, Meetings skips the time ("TBD") and shows the notes below first.
 * Turn this off once a real meeting time exists.
 */
export const MEETING_TIME_TBD = true;

export const CLUB_STATUS =
  "Yes, we're a registered student organization at UC Davis.\nWe're still setting our regular meeting time for Winter Quarter 2027. We'll announce it on Discord.";

export const REGULAR_MEETING: RegularMeeting | null = {
  summary: "TBD",
  notes:
    "We're still setting our regular meeting time for Winter Quarter 2027.\nWe'll announce it on Discord.",
};

export const ONE_OFF_MEETINGS: OneOffMeeting[] = [];

export const MEETINGS_LAST_UPDATED = "December 28, 2026";
