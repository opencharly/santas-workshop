// Random values for OpenClaw that no other visit gets. Node takes them from a generator in its own memory, and keeps some IDs
// and numbers in reserve. The sleeping machine holds a running OpenClaw, so every visit woke up with the same generator and the
// same reserve, and got the same IDs again. The chats kept in the browser had already used them: OpenClaw then refused its own
// new messages, or took a new question for the old one with that ID and never answered it. Linux gets new randomness from the
// browser whenever it wakes up, so the IDs, bytes and whole numbers come from Linux here.
// OpenClaw starts its worker threads, which store the chats, with an empty list of Node's arguments, and so without this file:
// it hands itself on to them.
import crypto from "node:crypto";
import { openSync, readSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import threads from "node:worker_threads";
const linux = openSync("/dev/urandom", "r");
const fill = (values) => { const b = Buffer.from(values.buffer, values.byteOffset, values.byteLength); for (let at = 0; at < b.length; ) at += readSync(linux, b, at, b.length - at); return values; };
const give = (value, done) => (done ? void process.nextTick(done, null, value) : value);

crypto.randomBytes = (size, done) => give(fill(Buffer.alloc(size)), done);
crypto.randomInt = (min, max, done) => { if (typeof max !== "number") [min, max, done] = [0, min, max]; return give(min + (fill(Buffer.alloc(6)).readUIntBE(0, 6) % (max - min)), done); };
crypto.randomUUID = () => { const b = fill(Buffer.alloc(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128; return b.toString("hex").replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-"); };
globalThis.Crypto.prototype.randomUUID = crypto.randomUUID;
globalThis.Crypto.prototype.getRandomValues = fill;

const { Worker } = threads;
threads.Worker = class extends Worker {
	constructor(file, options) { super(file, options?.execArgv ? { ...options, execArgv: ["--import", import.meta.url, ...options.execArgv] } : options); }
};
syncBuiltinESMExports(); // for "import { randomUUID }"
