// Proposal only. Implementations and final domain semantics belong to their owners.
export interface SnapshotStore<T> {
  load(): Promise<T | null>;
  commit(expectedRevision: number | null, next: T): Promise<void>;
  close(): void;
}
export interface RecallEvent {eventId:string;cardId:string;contentRevision:number;occurredAtMs:number;grade:"again"|"good"}
export interface Scheduler<S> { review(previous:Readonly<S>|null,event:Readonly<RecallEvent>):Readonly<S> }
export interface ConstructionEngine<W,C> { apply(world:Readonly<W>,command:Readonly<C>):Readonly<W> }
// Integration must atomically commit event uniqueness, scheduler projection and any reward ledger.
// Renderer consumes read-only projections; never awards or persists currency.
