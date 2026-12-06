/** UI contract proposal, not native persistence implementation. All snapshots are read-only to UI. */
export type Tab = 'home'|'lexicon'|'world'|'stats'|'practice';
export type Intent = {kind:'start'|'end'}|{kind:'expose';cardId:string}|{kind:'prepare';cardId:string;unaided:boolean}|{kind:'grade';cardId:string;grade:'again'|'good'};
export interface Building {id:string;type:string;level:number;x:number;z:number;turn:number;model:string;pivot:[number,number,number]}
export interface WorldProjection {width:number;depth:number;terrain:(number|null)[][];buildings:Building[]}
export interface Snapshot {mode:'synthetic-memory-only'|'native-authoritative'|'unrecorded';cards:{id:string;prompt:string;answer:string}[];world:WorldProjection;practice:{active:boolean;phase:'idle'|'exposure'|'recall'|'grade'|'complete';card:{id:string;prompt:string;answer:string|null}|null;unaided:boolean};stats:{total:number;good:number;again:number}}
export interface Adapter {get():Snapshot|Promise<Snapshot>;dispatch(intent:Intent):Snapshot|Promise<Snapshot>}
// Native owner supplies authoritative clock, intent identity, revision, persistence and readback. UI never fabricates UTC or awards currency.
