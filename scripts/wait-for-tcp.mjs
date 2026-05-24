import net from 'node:net';

const host = process.env.POSTGRES_HOST ?? '127.0.0.1';
const port = Number(process.env.POSTGRES_PORT ?? 5432);
const timeoutMs = Number(process.env.POSTGRES_WAIT_TIMEOUT_MS ?? 30000);
const startedAt = Date.now();

if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`Invalid POSTGRES_PORT: ${process.env.POSTGRES_PORT}`);
}

await waitForTcp();
console.log(`TCP ${host}:${port} is ready`);

async function waitForTcp() {
  while (Date.now() - startedAt < timeoutMs) {
    if (await canConnect()) {
      return;
    }
    await sleep(500);
  }
  throw new Error(`Timed out waiting for TCP ${host}:${port}`);
}

function canConnect() {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    socket.setTimeout(1000);
    socket.once('connect', () => {
      socket.end();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
