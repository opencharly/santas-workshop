// The sleeping machine must not hold the source of random values: every visit would wake up with the same one. Asks Node with
// new-ids.mjs, as OpenClaw is started, in its main thread and in worker threads started in each way that OpenClaw does.
//   node test/new-ids.mjs
import { spawnSync } from "node:child_process";
import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { isMainThread, parentPort, SHARE_ENV, Worker } from "node:worker_threads";

const me = fileURLToPath(import.meta.url), file = fileURLToPath(new URL("../santas-workshop/image/files/usr/local/lib/santas-workshop/new-ids.mjs", import.meta.url));
/** Do all values come from Linux? Node's own functions take them from its memory. And are they what Node's would be? */
async function fromLinux() {
	const web = globalThis.crypto, whole = (n, min, max) => Number.isInteger(n) && n >= min && n < max;
	if (![randomBytes, randomInt, randomUUID, web.randomUUID, web.getRandomValues].every((f) => /fill\(|readSync\(linux/.test(f.toString()))) return false;
	const uuid = [randomUUID(), web.randomUUID(), randomUUID({ disableEntropyCache: true })], numbers = Array.from({ length: 200 }, () => randomInt(3, 6)), values = new Uint32Array(4);
	return new Set(uuid).size === 3 && uuid.every((id) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)) && new Set(numbers).size === 3 && numbers.every((n) => whole(n, 3, 6)) && whole(randomInt(2 ** 47), 0, 2 ** 47)
		&& whole(await promisify((done) => randomInt(5, done))(), 0, 5) && whole(await promisify((done) => randomInt(3, 5, done))(), 3, 5) && randomBytes(20).length === 20 && !randomBytes(20).equals(randomBytes(20)) && (await promisify(randomBytes)(20)).length === 20
		&& web.getRandomValues(values) === values && values.some(Boolean);
}
if (!isMainThread) parentPort.postMessage(await fromLinux());
else if (process.argv[2] === "inside") {
	const ways = { "a worker thread": {}, "one with an empty list of arguments": { execArgv: [] }, "one with an empty environment too": { execArgv: [], env: {} }, "one that shares the environment": { execArgv: [], env: SHARE_ENV } };
	const got = { "the main thread": await fromLinux() };
	for (const [name, options] of Object.entries(ways)) got[name] = await new Promise((ok, no) => { new Worker(new URL(import.meta.url), options).once("message", ok).once("error", no); });
	console.log(JSON.stringify(got));
} else {
	const run = (...args) => { const r = spawnSync(process.execPath, [...args, me, "inside"], { encoding: "utf8" }); if (r.status !== 0) throw new Error(r.stderr); return JSON.parse(r.stdout); };
	let bad = 0; const check = (ok, what) => { console.log(`${ok ? "ok  " : "FAIL"} ${what}`); if (!ok) bad = 1; };
	check(Object.values(run()).every((v) => !v), "without the file every thread takes them from Node's memory: this test can see it");
	for (const [name, ok] of Object.entries(run("--import", file))) check(ok, `${name} takes every random value from Linux`);
	process.exitCode = bad;
}
