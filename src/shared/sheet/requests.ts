/** One-off orders from the shell to a panel. The identifier tells two identical orders apart; 0 means none. */
export interface RestRequest {
  id: number;
  rest: string | null;
}

export interface SectionRevealRequest {
  id: number;
  section: string | null;
}
