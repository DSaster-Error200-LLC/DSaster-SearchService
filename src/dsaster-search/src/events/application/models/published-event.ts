/** An event as Event Service publishes it, at one of its versions. */
export interface PublishedEvent {
  readonly id: string;
  readonly version: number;
  readonly name: string;
  readonly artist: string;
  readonly date: Date;
  readonly venueId: string;
}
