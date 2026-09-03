import { execFileSync } from 'node:child_process';
import net from 'node:net';

const LOCAL_HOST = '127.0.0.1';
const LOCAL_PORT = 55432;
const TARGET_PORT = 5432;

function getWslIp() {
  const output = execFileSync(
    'wsl.exe',
    ['-u', 'root', '-e', 'bash', '-lc', "hostname -I | awk '{print $1}'"],
    { encoding: 'utf8' }
  ).trim();

  if (!output) {
    throw new Error('Failed to resolve WSL IP address.');
  }

  return output;
}

const targetHost = getWslIp();

const server = net.createServer((clientSocket) => {
  const remote = `${clientSocket.remoteAddress ?? 'unknown'}:${clientSocket.remotePort ?? 'unknown'}`;
  console.log(`[postgres-proxy] incoming ${remote}`);

  const targetSocket = net.createConnection({
    host: targetHost,
    port: TARGET_PORT
  });

  targetSocket.on('connect', () => {
    console.log(`[postgres-proxy] connected ${remote} -> ${targetHost}:${TARGET_PORT}`);
  });

  clientSocket.pipe(targetSocket);
  targetSocket.pipe(clientSocket);

  const closeSockets = () => {
    if (!clientSocket.destroyed) clientSocket.destroy();
    if (!targetSocket.destroyed) targetSocket.destroy();
  };

  clientSocket.on('error', closeSockets);
  targetSocket.on('error', closeSockets);
  clientSocket.on('close', closeSockets);
  targetSocket.on('close', closeSockets);
});

server.on('error', (error) => {
  console.error(`[postgres-proxy] ${error.message}`);
  process.exit(1);
});

server.listen(LOCAL_PORT, LOCAL_HOST, () => {
  console.log(
    `[postgres-proxy] listening on ${LOCAL_HOST}:${LOCAL_PORT} -> ${targetHost}:${TARGET_PORT}`
  );
});
