const clock = "manual-virtual-2026-01-01-v1";
const format = "wor12d-manual-qa-backup-v1";
export const maxBytes = 8 * 1024 * 1024;
async function digest(text) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,"0")).join("");
}
function verify(core, snapshot) {
  core.validate(snapshot);
  let last = Date.UTC(2026,0,1,3);
  let prior = "";
  for (const {command,acceptedAtMs} of snapshot.commands) {
    let delta = 3000;
    if (command.kind === "recall" || (command.kind === "prepare" && prior === "expose")) delta = 0;
    if (command.kind === "start" && prior === "end") delta = 86400000;
    if (acceptedAtMs !== last + delta) throw Error("가상 시각 기록 불일치");
    prior = command.kind;
    last = acceptedAtMs;
  }
}
export async function encode(core, trial, snapshot) {
  verify(core,snapshot);
  const data = {format,clock,profile:trial.profile,packageSha256:trial.packageSha256,snapshot};
  const content = JSON.stringify(data);
  const raw = JSON.stringify({data,sha256:await digest(content)});
  if (new TextEncoder().encode(raw).length > maxBytes) throw Error("백업 크기 제한");
  return raw;
}
export async function decode(core, trial, raw) {
  if (new TextEncoder().encode(raw).length > maxBytes) throw Error("백업 크기 제한");
  const {data,sha256} = JSON.parse(raw);
  if (!data || data.format !== format || data.clock !== clock || data.profile !== trial.profile ||
      data.packageSha256 !== trial.packageSha256 || await digest(JSON.stringify(data)) !== sha256) throw Error("백업 식별자 또는 체크섬 불일치");
  verify(core,data.snapshot);
  return data.snapshot;
}
