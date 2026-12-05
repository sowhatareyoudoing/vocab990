// WORLD-01 integration proposal; no storage or renderer implementation.
export type InstanceId = `bld_${string}`;
export type CommandId = `cmd_${string}`;
export type TypeId = "command" | "power" | "research" | "data" | "bio" | "hangar";
export type Turn = 0 | 1 | 2 | 3;
export interface Building {
  readonly instanceId: InstanceId; readonly typeId: TypeId;
  readonly x: number; readonly z: number; readonly turn: Turn; readonly level: number;
}
type C = { readonly commandId: CommandId };
export type Command = C & (
  | { readonly kind: "build"; readonly instanceId: InstanceId; readonly typeId: TypeId; readonly x: number; readonly z: number; readonly turn: Turn }
  | { readonly kind: "move"; readonly instanceId: InstanceId; readonly x: number; readonly z: number }
  | { readonly kind: "rotate"; readonly instanceId: InstanceId; readonly turn: Turn }
  | { readonly kind: "upgrade"; readonly instanceId: InstanceId }
  | { readonly kind: "expand"; readonly width: number; readonly depth: number }
);
export interface RecallEvent {
  readonly eventId: string; readonly cardId: string; readonly contentRevision: number;
  readonly occurredAtMs: number; readonly grade: "again" | "good";
}
export type JournalEntry =
  | { readonly kind: "command"; readonly payload: Command }
  | { readonly kind: "reward"; readonly payload: RecallEvent };
export interface LedgerEntry {
  readonly revision: number; readonly sourceId: string;
  readonly kind: Command["kind"] | "reward"; readonly delta: number; readonly balance: number;
}
export interface WorldSnapshot {
  readonly schema: 1; readonly policy: "world01-pilot-v1"; readonly revision: number;
  readonly width: number; readonly depth: number; readonly credits: number;
  readonly buildings: readonly Building[]; readonly ledger: readonly LedgerEntry[];
  readonly journal: readonly JournalEntry[];
}
export interface StageResult {
  readonly status: "staged" | "duplicate"; readonly next: WorldSnapshot;
}
export interface WorldEngine {
  initial(): WorldSnapshot;
  validateSnapshot(snapshot: unknown): WorldSnapshot;
  footprint(typeId: TypeId, turn: Turn): [number, number];
  pivot(building: Building): {x:number;y:number;z:number;angle:number};
  stageCommand(snapshot: WorldSnapshot, command: Command, expectedRevision: number): StageResult;
  // Input must already be validated against catalog and eligibility by 01/03.
  stageReward(snapshot: WorldSnapshot, validatedRecall: RecallEvent, expectedRevision: number): StageResult;
}
// Implemented by 01, not WORLD-01. Aggregate has its own CAS revision.
// Transaction MUST include event uniqueness, scheduler, world journal, ledger, and revision.
export interface AtomicAggregateStore<A> {
  load(): Promise<A | null>;
  commit(expectedAggregateRevision: number | null, next: A): Promise<void>;
}
