export type Active = {
  start: number;
};

export type Session = {
  id: string;
  start: number;
  end: number;
};

export type Quote = {
  id: string;
  text: string;
  author: string | null;
};

export type ClockState = {
  now: number;
  active: Active | null;
  sessions: Session[];
  quotes: Quote[];
};
