#!/usr/bin/env node
/**
 * Alaichi USB Serial -> HTTP POST fallback bridge (Person 4).
 *
 * Reads one JSON reading per line from the ESP32-S3 serial port (or --stdin)
 * and forwards it to POST /api/readings with the required X-Device-Key header.
 * Diagnostic lines (e.g. "[alaichi] ...") are ignored.
 *
 * Usage:
 *   DEVICE_API_KEY=your-key node scripts/serial-bridge.js --port COM3
 *   DEVICE_API_KEY=your-key node scripts/serial-bridge.js --stdin
 *
 * Options:
 *   --port <path>   Serial port (e.g. COM3, /dev/ttyACM0). Or set SERIAL_PORT.
 *   --baud <rate>   Baud rate (default: 115200).
 *   --url <url>     API endpoint (default: http://localhost:3000/api/readings).
 *   --key <key>     Device API key (prefer DEVICE_API_KEY env var).
 *   --stdin         Read lines from stdin instead of a serial port (for testing).
 */

const readline = require("readline");
const { spawn } = require("child_process");

function parseArgs(argv) {
  const args = {
    port: process.env.SERIAL_PORT || "",
    baud: Number(process.env.SERIAL_BAUD || 115200),
    url: process.env.ALAICHI_API_URL || "http://localhost:3000/api/readings",
    key: process.env.DEVICE_API_KEY || "",
    stdin: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === "--port" && argv[i + 1]) {
      args.port = argv[++i];
    } else if (flag === "--baud" && argv[i + 1]) {
      args.baud = Number(argv[++i]);
    } else if (flag === "--url" && argv[i + 1]) {
      args.url = argv[++i];
    } else if (flag === "--key" && argv[i + 1]) {
      args.key = argv[++i];
    } else if (flag === "--stdin") {
      args.stdin = true;
    }
  }

  return args;
}

function isValidReadingShape(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return false;
  if (typeof obj.batchId !== "string" || !obj.batchId) return false;
  if (typeof obj.deviceId !== "string" || !obj.deviceId) return false;
  if (!Number.isInteger(obj.seq) || obj.seq < 1) return false;
  if (typeof obj.T !== "number" || !Number.isFinite(obj.T)) return false;
  if (obj.RH !== null && (typeof obj.RH !== "number" || !Number.isFinite(obj.RH))) {
    return false;
  }
  if (obj.dhtT !== null && (typeof obj.dhtT !== "number" || !Number.isFinite(obj.dhtT))) {
    return false;
  }
  return true;
}

async function forwardReading(payload, apiUrl, apiKey) {
  const body = JSON.stringify({
    batchId: payload.batchId,
    deviceId: payload.deviceId,
    seq: payload.seq,
    T: payload.T,
    RH: payload.RH,
    dhtT: payload.dhtT,
  });

  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Device-Key": apiKey,
    },
    body,
  });

  if (response.ok) {
    console.log(`[bridge] Forwarded seq=${payload.seq} T=${payload.T} -> ${response.status}`);
    return;
  }

  const errText = await response.text().catch(() => "");
  console.error(
    `[bridge] Server rejected seq=${payload.seq} (${response.status}): ${errText}`
  );
}

function createLineProcessor(apiUrl, apiKey) {
  let queue = Promise.resolve();

  return function handleLine(rawLine) {
    const line = String(rawLine).trim();
    if (!line || !line.startsWith("{")) {
      // Ignore empty lines and ESP32 diagnostic logs.
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(line);
    } catch {
      console.warn("[bridge] Ignoring malformed JSON line:", line);
      return;
    }

    if (!isValidReadingShape(parsed)) {
      console.warn("[bridge] Ignoring JSON line not matching reading contract:", line);
      return;
    }

    queue = queue
      .then(() => forwardReading(parsed, apiUrl, apiKey))
      .catch((err) => {
        console.error(`[bridge] Network error forwarding seq=${parsed.seq}:`, err.message);
      });
  };
}

function startStdinMode(handleLine) {
  console.log("[bridge] Reading JSON lines from stdin...");
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });
  rl.on("line", handleLine);
}

function startWindowsPowerShellSerial(portPath, baudRate, handleLine) {
  // Validate port name to prevent command injection (e.g. COM4 or \\.\COM12).
  if (!/^(\\\\\.\\)?COM\d+$/i.test(portPath)) {
    console.error(`[bridge] Invalid Windows COM port name: ${portPath}`);
    process.exit(1);
  }

  const psScript = [
    `$port = New-Object System.IO.Ports.SerialPort '${portPath}',${baudRate},'None',8,'one'`,
    `$port.ReadTimeout = 1000`,
    `$port.DtrEnable = $true`,
    `$port.Open()`,
    `Write-Host "[bridge] Listening on ${portPath} at ${baudRate} baud (Windows .NET SerialPort)"`,
    `try {`,
    `  while ($port.IsOpen) {`,
    `    try {`,
    `      $line = $port.ReadLine()`,
    `      if ($line) { [Console]::Out.WriteLine($line) }`,
    `    } catch [System.TimeoutException] {}`,
    `  }`,
    `} finally {`,
    `  if ($port.IsOpen) { $port.Close() }`,
    `}`,
  ].join("; ");

  const child = spawn("powershell.exe", ["-NoProfile", "-Command", psScript], {
    stdio: ["ignore", "pipe", "inherit"],
  });

  const rl = readline.createInterface({
    input: child.stdout,
    crlfDelay: Infinity,
  });
  rl.on("line", handleLine);

  child.on("exit", (code) => {
    console.error(`[bridge] Serial reader exited with code ${code}`);
    process.exit(code || 0);
  });
}

function startSerialMode(portPath, baudRate, handleLine) {
  let SerialPort;
  let ReadlineParser;

  try {
    ({ SerialPort } = require("serialport"));
    ({ ReadlineParser } = require("@serialport/parser-readline"));
  } catch (err) {
    if (err && err.code === "MODULE_NOT_FOUND") {
      if (process.platform === "win32") {
        startWindowsPowerShellSerial(portPath, baudRate, handleLine);
        return;
      }
      console.error(
        "[bridge] Missing 'serialport' / '@serialport/parser-readline' package.\n" +
          "Ask Person 1 / the team before adding dependencies to package.json, or test with --stdin."
      );
      process.exit(1);
    }
    throw err;
  }

  const port = new SerialPort({ path: portPath, baudRate });
  const parser = port.pipe(new ReadlineParser({ delimiter: "\n" }));

  port.on("open", () => {
    console.log(`[bridge] Listening on ${portPath} at ${baudRate} baud`);
  });

  port.on("error", (err) => {
    console.error("[bridge] Serial port error:", err.message);
  });

  parser.on("data", handleLine);
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args.key) {
    console.error("[bridge] Error: DEVICE_API_KEY is required (env DEVICE_API_KEY or --key).");
    process.exit(1);
  }

  if (!args.stdin && !args.port) {
    console.error("[bridge] Error: specify --port <COMx|/dev/tty...> or --stdin.");
    process.exit(1);
  }

  const handleLine = createLineProcessor(args.url, args.key);

  if (args.stdin) {
    startStdinMode(handleLine);
  } else {
    startSerialMode(args.port, args.baud, handleLine);
  }
}

main();
