import { describe, expect, it } from "vitest";
import {
  resolveCallToolArgs,
  type ArgsIO,
} from "../src/call-tool-args.js";

function fakeIO(overrides: Partial<ArgsIO> = {}): ArgsIO {
  return {
    readFile: async () => {
      throw new Error("readFile not stubbed");
    },
    readStdin: async () => {
      throw new Error("readStdin not stubbed");
    },
    stdinIsTTY: false,
    ...overrides,
  };
}

describe("resolveCallToolArgs", () => {
  it("reads --args-file and returns the parsed object", async () => {
    const io = fakeIO({
      readFile: async (p) => {
        expect(p).toBe("./input.json");
        return '{"sql":"select 1"}';
      },
    });

    const result = await resolveCallToolArgs(
      { argsFile: "./input.json" },
      io,
    );

    expect(result).toEqual({ sql: "select 1" });
  });

  it("names the path and reason when --args-file cannot be read", async () => {
    const io = fakeIO({
      readFile: async () => {
        throw new Error("ENOENT: no such file or directory");
      },
    });

    await expect(
      resolveCallToolArgs({ argsFile: "./missing.json" }, io),
    ).rejects.toThrow(
      /Cannot read --args-file \.\/missing\.json: ENOENT/,
    );
  });

  it("fails immediately when --args-file - has a TTY on stdin", async () => {
    const io = fakeIO({
      stdinIsTTY: true,
      readStdin: async () => {
        throw new Error("should not wait on a TTY");
      },
    });

    await expect(resolveCallToolArgs({ argsFile: "-" }, io)).rejects.toThrow(
      /--args-file - expects piped input on stdin/,
    );
  });

  it("reads piped stdin for --args-file -", async () => {
    const io = fakeIO({
      stdinIsTTY: false,
      readStdin: async () => '{"n":2}\n',
    });

    expect(await resolveCallToolArgs({ argsFile: "-" }, io)).toEqual({ n: 2 });
  });

  it("rejects empty or whitespace-only --args-file input", async () => {
    const fileIO = fakeIO({ readFile: async () => " \n\t " });
    await expect(
      resolveCallToolArgs({ argsFile: "./empty.json" }, fileIO),
    ).rejects.toThrow(/--args-file \.\/empty\.json is empty/);

    const stdinIO = fakeIO({ readStdin: async () => "   " });
    await expect(
      resolveCallToolArgs({ argsFile: "-" }, stdinIO),
    ).rejects.toThrow(/--args-file - is empty/);
  });

  it("names the file when its contents are not valid JSON", async () => {
    const io = fakeIO({ readFile: async () => "{not json" });

    await expect(
      resolveCallToolArgs({ argsFile: "./bad.json" }, io),
    ).rejects.toThrow(/^Invalid JSON in --args-file \.\/bad\.json: /);
  });

  it("strips a leading UTF-8 BOM from file contents", async () => {
    const io = fakeIO({ readFile: async () => "\uFEFF{\"a\":1}" });

    expect(
      await resolveCallToolArgs({ argsFile: "./bom.json" }, io),
    ).toEqual({ a: 1 });
  });

  it("defaults to an empty object when neither source is given", async () => {
    const result = await resolveCallToolArgs({}, fakeIO());
    expect(result).toEqual({});
  });

  it("rejects --args together with --args-file before reading anything", async () => {
    const io = fakeIO({
      readFile: async () => {
        throw new Error("should not read");
      },
    });

    await expect(
      resolveCallToolArgs({ args: "{}", argsFile: "./input.json" }, io),
    ).rejects.toThrow(/use either --args or --args-file, not both/i);
  });
});
