// A throwaway Postgres on 127.0.0.1 for the browser tests: PGlite behind the real
// wire protocol, set up by the real migration script. Nothing is written to disk.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const [port, readyPort] = process.argv.slice(2).map(Number);
const url = `postgres://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
await new PGLiteSocketServer({ db: await PGlite.create(), port, host: "127.0.0.1", maxConnections: 20 }).start();

const migrate = () =>
  new Promise((resolve, reject) => {
    spawn(process.execPath, ["scripts/migrate.mjs"], { stdio: "inherit", env: { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: "" } })
      .on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`migrate exited with ${code}`))));
  });
await migrate();
await migrate(); // A second deployment must find nothing to do.
createServer((_req, res) => res.end("ready")).listen(readyPort, "127.0.0.1");
