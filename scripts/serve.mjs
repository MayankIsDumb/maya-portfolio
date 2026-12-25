import { preview } from "./browser.mjs";

const port = Number(process.env.PORT ?? 4173);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error("Invalid preview port");
const server = await preview(port);
console.log("Local portfolio preview:", server.origin);
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, server.close);
