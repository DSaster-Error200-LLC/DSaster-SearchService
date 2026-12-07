export interface RegisterEventCommand {
  readonly id: string;
  readonly name: string;
  readonly artist: string;
  readonly date: Date;
  readonly venueId: string;
}
