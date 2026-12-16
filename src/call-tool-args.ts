/**
 * Resolve call-tool Tool arguments from --args (inline), --args-file <path>,
 * or stdin (--args-file -). Runs before any connect attempt; schema checks
 * happen later in validate-tool-args.ts.
 */

import { readFile } from "node:fs/promises";

/** Value of --args-file that reads from stdin instead of a path. */
const STDIN_PATH = "-";

export interface ArgsIO {
  readFile(path: string): Promise<string>;
  readStdin(): Promise<string>;
  stdinIsTTY: boolean;
}

/** Real filesystem and process stdin. */
export const nodeArgsIO: ArgsIO = {
  readFile: (path) => readFile(path, "utf8"),
  readStdin: async () => {
    const chunks: Buffer[] = [];
    for await (const chunk of process.stdin) {
      chunks.push(Buffer.from(chunk as Buffer));
    }
    return Buffer.concat(chunks).toString("utf8");
  },
  stdinIsTTY: process.stdin.isTTY === true,
};

export interface ArgsSources {
  args?: string;
  argsFile?: string;
}

export async function resolveCallToolArgs(
  sources: ArgsSources,
  io: ArgsIO,
): Promise<Record<string, unknown>> {
  const raw = await readRaw(sources, io);
  return parseObject(raw.text, raw.source);
}

interface RawInput {
  text: string;
  /** Set when the text came from --args-file; names it in parse errors. */
  source?: string;
}

async function readRaw(sources: ArgsSources, io: ArgsIO): Promise<RawInput> {
  if (sources.args !== undefined && sources.argsFile !== undefined) {
    throw new Error("Use either --args or --args-file, not both");
  }
  if (sources.argsFile === STDIN_PATH) {
    if (io.stdinIsTTY) {
      throw new Error(`--args-file ${STDIN_PATH} expects piped input on stdin`);
    }
    const source = `--args-file ${STDIN_PATH}`;
    return { text: requireNonEmpty(await io.readStdin(), source), source };
  }
  if (sources.argsFile !== undefined) {
    let text: string;
    try {
      text = await io.readFile(sources.argsFile);
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      throw new Error(
        `Cannot read --args-file ${sources.argsFile}: ${reason}`,
        { cause: err },
      );
    }
    const source = `--args-file ${sources.argsFile}`;
    return { text: requireNonEmpty(stripBom(text), source), source };
  }
  return { text: sources.args ?? "{}" };
}

function parseObject(text: string, source?: string): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch (err) {
    if (source !== undefined) {
      const reason = err instanceof Error ? err.message : String(err);
      throw new Error(`Invalid JSON in ${source}: ${reason}`, { cause: err });
    }
    throw new Error(`Invalid JSON for --args: ${text}`, { cause: err });
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("--args must be a JSON object");
  }
  return parsed as Record<string, unknown>;
}

function requireNonEmpty(text: string, label: string): string {
  if (text.trim() === "") {
    throw new Error(`${label} is empty`);
  }
  return text;
}

function stripBom(text: string): string {
  return text.startsWith("\uFEFF") ? text.slice(1) : text;
}
