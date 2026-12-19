export type Active = {
  start: number;
};

export type Session = {
  id: string;
  start: number;
  end: number;
};

export type ClockState = {
  now: number;
  active: Active | null;
  sessions: Session[];
};
