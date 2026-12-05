"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Usb, Unplug } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface WebSerialPort {
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  readable: ReadableStream<Uint8Array> | null;
}

interface WebSerialNavigator {
  serial?: {
    requestPort(): Promise<WebSerialPort>;
  };
}

function subscribeToSerialSupport() {
  return () => {};
}

function getSerialSupportSnapshot() {
  return typeof navigator !== "undefined" &&
    Boolean((navigator as unknown as WebSerialNavigator).serial);
}

interface UsbSerialButtonProps {
  activeBatchId: string | null;
  onEnsureLiveBatch: () => Promise<string>;
  onReadingSent: () => void;
}

export function UsbSerialButton({
  activeBatchId,
  onEnsureLiveBatch,
  onReadingSent,
}: UsbSerialButtonProps) {
  const supported = useSyncExternalStore(
    subscribeToSerialSupport,
    getSerialSupportSnapshot,
    () => false,
  );
  const [connected, setConnected] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const portRef = useRef<WebSerialPort | null>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<string> | null>(null);
  const activeBatchRef = useRef<string | null>(activeBatchId);
  const stopRequestedRef = useRef(false);

  useEffect(() => {
    activeBatchRef.current = activeBatchId;
  }, [activeBatchId]);

  async function disconnect() {
    stopRequestedRef.current = true;
    try {
      await readerRef.current?.cancel();
    } catch {
      // Ignore cancel errors on close.
    }
    readerRef.current = null;

    try {
      await portRef.current?.close();
    } catch {
      // Ignore close errors.
    }
    portRef.current = null;
    setConnected(false);
    setStatusText(null);
  }

  useEffect(() => {
    return () => {
      void disconnect();
    };
  }, []);

  async function forwardLine(rawLine: string, targetBatchId: string) {
    const line = rawLine.trim();
    if (!line.startsWith("{")) return;

    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(line) as Record<string, unknown>;
    } catch {
      return;
    }

    if (
      typeof parsed.deviceId !== "string" ||
      typeof parsed.seq !== "number" ||
      typeof parsed.T !== "number"
    ) {
      return;
    }

    const batchId = activeBatchRef.current || targetBatchId || String(parsed.batchId || "B-LIVE");

    const response = await fetch("/api/usb-readings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        batchId,
        deviceId: parsed.deviceId,
        seq: parsed.seq,
        T: parsed.T,
        RH: parsed.RH ?? null,
        dhtT: parsed.dhtT ?? null,
      }),
    });

    if (response.ok) {
      setErrorText(null);
      setStatusText(`seq ${parsed.seq} · ${parsed.T}°C`);
      onReadingSent();
      return;
    }

    if (response.status !== 409) {
      setErrorText(`API error (${response.status})`);
    }
  }

  async function handleConnect() {
    const serialApi = (navigator as unknown as WebSerialNavigator).serial;
    if (!serialApi) {
      setErrorText("Web Serial requires Chrome or Edge");
      return;
    }

    setErrorText(null);

    let port: WebSerialPort;
    try {
      port = await serialApi.requestPort();
      await port.open({ baudRate: 115200 });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to open USB port";
      if (!message.toLowerCase().includes("no port selected")) {
        setErrorText(message);
      }
      return;
    }

    let targetBatchId = activeBatchRef.current;
    if (!targetBatchId) {
      try {
        targetBatchId = await onEnsureLiveBatch();
      } catch {
        targetBatchId = "B-LIVE";
      }
    }

    portRef.current = port;
    stopRequestedRef.current = false;
    setConnected(true);
    setStatusText("Listening (115200)");

    if (!port.readable) {
      setErrorText("USB port is not readable");
      await disconnect();
      return;
    }

    const decoder = new TextDecoderStream();
    const pipeDone = port.readable
      .pipeTo(decoder.writable as unknown as WritableStream<Uint8Array>)
      .catch(() => {});
    const reader = decoder.readable.getReader();
    readerRef.current = reader;

    let buffer = "";
    try {
      while (!stopRequestedRef.current) {
        const { value, done } = await reader.read();
        if (done) break;
        if (!value) continue;

        buffer += value;
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          await forwardLine(line, targetBatchId);
        }
      }
    } catch (err) {
      if (!stopRequestedRef.current) {
        setErrorText(err instanceof Error ? err.message : "USB disconnected");
      }
    } finally {
      await pipeDone;
      await disconnect();
    }
  }

  if (!supported) {
    return (
      <Badge variant="outline" className="text-xs text-slate-500">
        USB Direct: Chrome/Edge only
      </Badge>
    );
  }

  if (connected) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="bg-emerald-600 text-white hover:bg-emerald-600 font-medium">
          <Usb className="mr-1.5 h-3 w-3" />
          USB Connected{statusText ? ` · ${statusText}` : ""}
        </Badge>
        <Button variant="outline" size="sm" onClick={() => void disconnect()}>
          <Unplug className="mr-1.5 h-3.5 w-3.5" />
          Disconnect
        </Button>
        {errorText && <span className="text-xs text-red-600">{errorText}</span>}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" onClick={() => void handleConnect()}>
        <Usb className="mr-1.5 h-3.5 w-3.5" />
        Connect USB
      </Button>
      {errorText && <span className="text-xs text-red-600">{errorText}</span>}
    </div>
  );
}
