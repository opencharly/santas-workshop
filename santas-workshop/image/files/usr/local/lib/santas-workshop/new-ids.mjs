// Node makes 128 random IDs in advance and keeps them in memory. The sleeping machine holds a running OpenClaw, so every
// visit woke up with the same IDs. The chats kept in the browser had already used them: OpenClaw then refused its own new
// messages, or took a new question for the old one with that ID and never answered it. Node's own option makes each ID when
// it is asked for. OpenClaw starts its worker threads, which store the chats, with an empty list of Node's arguments, and so
// without this file: it hands itself on to them.
import crypto from "node:crypto";
import { syncBuiltinESMExports } from "node:module";
import threads from "node:worker_threads";
const { randomUUID } = crypto, { Worker } = threads;
crypto.randomUUID = () => randomUUID({ disableEntropyCache: true });
globalThis.Crypto.prototype.randomUUID = crypto.randomUUID;
threads.Worker = class extends Worker {
	constructor(file, options) { super(file, options?.execArgv ? { ...options, execArgv: ["--import", import.meta.url, ...options.execArgv] } : options); }
};
syncBuiltinESMExports(); // for "import { randomUUID }"
