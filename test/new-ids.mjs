// The sleeping machine must not hold random IDs made in advance: every visit would wake up with the same ones. Asks Node with
// new-ids.mjs, as OpenClaw is started, in its main thread and in worker threads started in each way that OpenClaw does.
//   node test/new-ids.mjs
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { isMainThread, parentPort, SHARE_ENV, Worker } from "node:worker_threads";

const me = fileURLToPath(import.meta.url), file = fileURLToPath(new URL("../santas-workshop/image/files/usr/local/lib/santas-workshop/new-ids.mjs", import.meta.url));
// Node's own function takes options, and without them it uses the IDs made in advance
const fresh = () => randomUUID.toString().includes("disableEntropyCache: true") && globalThis.crypto.randomUUID.toString().includes("disableEntropyCache: true") && /^[0-9a-f-]{36}$/.test(randomUUID()) && randomUUID() !== randomUUID();
if (!isMainThread) parentPort.postMessage(fresh());
else if (process.argv[2] === "inside") {
	const ways = { "a worker thread": {}, "one with an empty list of arguments": { execArgv: [] }, "one with an empty environment too": { execArgv: [], env: {} }, "one that shares the environment": { execArgv: [], env: SHARE_ENV } };
	const got = { "the main thread": fresh() };
	for (const [name, options] of Object.entries(ways)) got[name] = await new Promise((ok, no) => { new Worker(new URL(import.meta.url), options).once("message", ok).once("error", no); });
	console.log(JSON.stringify(got));
} else {
	const run = (...args) => { const r = spawnSync(process.execPath, [...args, me, "inside"], { encoding: "utf8" }); if (r.status !== 0) throw new Error(r.stderr); return JSON.parse(r.stdout); };
	let bad = 0; const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) bad = 1; };
	check(Object.values(run()).every((v) => !v), "without the file every thread has IDs made in advance: this test can see them");
	for (const [name, ok] of Object.entries(run("--import", file))) check(ok, `${name} makes each ID when it is asked for`);
	process.exitCode = bad;
}
