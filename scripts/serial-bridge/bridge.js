#!/usr/bin/env node
/**
 * Alaichi USB serial -> HTTP POST fallback bridge.
 *
 * Reads one JSON object per line from the ESP32-S3 serial port (or --stdin) and
 * forwards it to POST /api/readings with the required X-Device-Key header. The
 * server still validates every payload and owns ts/source/validity, so this
 * bridge cannot bypass the ingestion rules.
 *
 * Usage:
 *   DEVICE_API_KEY=your-key node scripts/serial-bridge/bridge.js --port COM3
 *   DEVICE_API_KEY=your-key node scripts/serial-bridge/bridge.js --stdin
 *
 * Options:
 *   --port <path>   Serial port (e.g. COM3, /dev/ttyACM0). Or set SERIAL_PORT.
 *   --baud <rate>   Baud rate (default 115200).
 *   --url <url>     API endpoint (default http://localhost:3000/api/readings).
 *   --key <key>     Device API key (prefer the DEVICE_API_KEY env var).
 *   --stdin         Read lines from stdin instead of a serial port (testing).
 */

const readline = require("readline");
const { spawn } = require("child_process");

const MAX_PENDING = 500;
const MAX_ATTEMPTS = 3;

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

/**
 * A forwards-able line must match the device contract exactly. Server-owned
 * fields (ts, source, valid) are not forwarded even if a device sends them.
 */
function parseReading(line) {
  let parsed;
  try {
    parsed = JSON.parse(line);
  } catch {
    return { error: "malformed JSON" };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { error: "not a JSON object" };
  }
  if (typeof parsed.batchId !== "string" || !parsed.batchId) {
    return { error: "missing batchId" };
  }
  if (typeof parsed.deviceId !== "string" || !parsed.deviceId) {
    return { error: "missing deviceId" };
  }
  if (!Number.isInteger(parsed.seq) || parsed.seq < 1) {
    return { error: "seq must be a positive integer" };
  }
  if (typeof parsed.T !== "number" || !Number.isFinite(parsed.T)) {
    return { error: "T must be a finite number" };
  }
  if (parsed.RH !== null && (typeof parsed.RH !== "number" || !Number.isFinite(parsed.RH))) {
    return { error: "RH must be a finite number or null" };
  }
  if (parsed.dhtT !== null && (typeof parsed.dhtT !== "number" || !Number.isFinite(parsed.dhtT))) {
    return { error: "dhtT must be a finite number or null" };
  }

  return {
    reading: {
      batchId: parsed.batchId,
      deviceId: parsed.deviceId,
      seq: parsed.seq,
      T: parsed.T,
      RH: parsed.RH,
      dhtT: parsed.dhtT,
    },
  };
}

async function postReading(reading, apiUrl, apiKey) {
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Device-Key": apiKey,
    },
    body: JSON.stringify(reading),
  });

  if (response.ok) {
    return;
  }

  const errText = await response.text().catch(() => "");
  const error = new Error(`HTTP ${response.status}: ${errText}`);
  error.status = response.status;
  throw error;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function createLineProcessor(apiUrl, apiKey) {
  // A bounded pending queue keeps sequence order across slow/offline periods.
  const pending = [];
  let running = false;

  async function drain() {
    if (running) return;
    running = true;
    try {
      while (pending.length > 0) {
        const reading = pending[0];
        let delivered = false;

        for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
          try {
            await postReading(reading, apiUrl, apiKey);
            delivered = true;
            break;
          } catch (err) {
            // A 4xx response means the payload itself is wrong: retrying will
            // not help, so report it and move on.
            if (typeof err.status === "number" && err.status >= 400 && err.status < 500) {
              console.error(`[bridge] Server rejected seq=${reading.seq}: ${err.message}`);
              break;
            }
            if (attempt === MAX_ATTEMPTS) {
              console.error(
                `[bridge] Giving up on seq=${reading.seq} after ${MAX_ATTEMPTS} attempts: ${err.message}`
              );
            } else {
              await sleep(500 * attempt);
            }
          }
        }

        pending.shift();
        if (delivered) {
          console.log(`[bridge] Forwarded seq=${reading.seq} T=${reading.T}`);
        }
      }
    } finally {
      running = false;
    }
  }

  return function handleLine(rawLine) {
    const line = String(rawLine).trim();
    if (!line || !line.startsWith("{")) {
      // Ignore empty lines and ESP32 diagnostic logs.
      return;
    }

    const result = parseReading(line);
    if (result.error) {
      console.warn(`[bridge] Ignoring line (${result.error}):`, line);
      return;
    }

    if (pending.length >= MAX_PENDING) {
      const dropped = pending.shift();
      console.error(`[bridge] Queue full, dropped buffered seq=${dropped.seq}`);
    }

    pending.push(result.reading);
    void drain();
  };
}

function startStdinMode(handleLine) {
  console.log("[bridge] Reading JSON lines from stdin...");
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", handleLine);
}

function startWindowsPowerShellSerial(portPath, baudRate, handleLine) {
  // Validate the port name to prevent command injection (COM4 or \\.\COM12).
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

  const rl = readline.createInterface({ input: child.stdout, crlfDelay: Infinity });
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
          "The team has not approved adding dependencies; use --stdin or the PowerShell fallback on Windows."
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
