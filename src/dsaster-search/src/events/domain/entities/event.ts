export interface Event {
  readonly id: string;
  /** The event's version in Event Service; 0 for an event registered here. */
  readonly version: number;
  readonly name: string;
  readonly artist: string;
  readonly date: Date;
  /** The venue's id in Venue Service. */
  readonly venueId: string;
}
