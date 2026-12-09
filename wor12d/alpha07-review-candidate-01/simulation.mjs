import {openPr80Simulation} from "../arch-01/src/core-loop/transaction.mjs";
import {aggregateCommand, payload, checkNew} from "../alpha-world/adapter.mjs";

export async function simulate(bytes) {
  const {core, trial} = await openPr80Simulation(bytes);
  let state = core.initial();
  let now = Date.UTC(2026, 0, 1, 3);
  const nextId = () => "cmd_" + (state.revision + 1).toString(16).padStart(16, "0");
  function apply(command) {
    state = core.stage(state, {id: nextId(), ...command}, state.revision, now).snapshot;
  }
  for (let day = 0; Object.keys(state.states).length < 24 && day < 30; day++) {
    now = Date.UTC(2026, 0, day + 1, 3);
    apply({kind: "start"});
    while (true) {
      now += 3000; // Fixed simulated response interval. All actions on this tick share its clock sample.
      const cardId = core.plan(state, now).next;
      if (!cardId) break;
      const lesson = trial.begin(cardId);
      if (!state.exposed.includes(cardId)) apply({kind: "expose", cardId});
      apply({kind: "prepare", cardId, unaided: true});
      lesson.reveal();
      const intent = lesson.selfReport("good");
      apply({kind: "recall", attemptId: state.pending.id, event: {
        eventId: "evt_" + nextId().slice(4), cardId: intent.cardId,
        contentRevision: intent.contentRevision, occurredAtMs: now, grade: intent.grade
      }});
    }
    apply({kind: "end"});
  }
  if (Object.keys(state.states).length !== 24) throw Error("24-card-coverage");
  const id = nextId();
  const build = payload({kind: "build", instanceId: "bld_" + id.slice(4), typeId: "research", x: 0, z: 0, turn: 0}, id);
  checkNew(state.world, build);
  apply(aggregateCommand(build, state.world.revision));
  core.validate(state);
  return state;
}

