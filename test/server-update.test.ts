import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { runMcpx } from "./helpers/run-mcpx.js";

async function writeConfig(servers: Record<string, unknown>): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "mcpx-"));
  const configPath = path.join(dir, "mcp.json");
  await writeFile(configPath, JSON.stringify({ mcpServers: servers }));
  return configPath;
}

async function readServers(configPath: string): Promise<Record<string, unknown>> {
  const raw = JSON.parse(await readFile(configPath, "utf8")) as {
    mcpServers: Record<string, unknown>;
  };
  return raw.mcpServers;
}

describe("mcpx server update", () => {
  it("changes only the given field and keeps the other fields", async () => {
    const configPath = await writeConfig({
      db: {
        description: "old purpose",
        command: "npx",
        args: ["-y", "@example/db-mcp"],
        env: { DB_URL: "postgres://localhost/app" },
      },
    });

    const result = await runMcpx(
      ["server", "update", "db", "--description", "new purpose"],
      { mcpConfig: configPath },
    );
    expect(result.exitCode).toBe(0);
    expect(result.stderr).toBe("");

    expect(await readServers(configPath)).toEqual({
      db: {
        description: "new purpose",
        command: "npx",
        args: ["-y", "@example/db-mcp"],
        env: { DB_URL: "postgres://localhost/app" },
      },
    });
  });

  it("updates command, args, and env of a stdio Server", async () => {
    const configPath = await writeConfig({
      db: { command: "npx", args: ["old"], env: { A: "1" } },
    });

    const result = await runMcpx(
      [
        "server",
        "update",
        "db",
        "--command",
        "node",
        "--args",
        '["server.js"]',
        "--env",
        '{"B":"2"}',
      ],
      { mcpConfig: configPath },
    );
    expect(result.exitCode).toBe(0);

    expect(await readServers(configPath)).toEqual({
      db: { command: "node", args: ["server.js"], env: { B: "2" } },
    });
  });

  it("updates url and headers of an HTTP Server", async () => {
    const configPath = await writeConfig({
      intellij: {
        url: "http://127.0.0.1:64342/mcp",
        headers: { Authorization: "Bearer old" },
      },
    });

    const result = await runMcpx(
      [
        "server",
        "update",
        "intellij",
        "--url",
        "http://127.0.0.1:64343/mcp",
        "--headers",
        '{"Authorization":"Bearer new"}',
      ],
      { mcpConfig: configPath },
    );
    expect(result.exitCode).toBe(0);

    expect(await readServers(configPath)).toEqual({
      intellij: {
        url: "http://127.0.0.1:64343/mcp",
        headers: { Authorization: "Bearer new" },
      },
    });
  });

  it("fails clearly for an unknown Server and leaves Config unchanged", async () => {
    const configPath = await writeConfig({ keep: { command: "true" } });

    const result = await runMcpx(
      ["server", "update", "missing", "--description", "x"],
      { mcpConfig: configPath },
    );
    expect(result.exitCode).not.toBe(0);
    expect(result.stdout).toBe("");
    expect(result.stderr).toMatch(/not found|unknown/i);
    expect(result.stderr).toMatch(/missing/);

    expect(await readServers(configPath)).toEqual({ keep: { command: "true" } });
  });

  it("fails when no field flag is given", async () => {
    const configPath = await writeConfig({ keep: { command: "true" } });

    const result = await runMcpx(["server", "update", "keep"], {
      mcpConfig: configPath,
    });
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/nothing to update|no .*flag|at least one/i);
    expect(await readServers(configPath)).toEqual({ keep: { command: "true" } });
  });

  it("rejects --url on a stdio Server (no transport switch in place)", async () => {
    const configPath = await writeConfig({ db: { command: "npx" } });

    const result = await runMcpx(
      ["server", "update", "db", "--url", "http://127.0.0.1:9/mcp"],
      { mcpConfig: configPath },
    );
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/remove|add|transport/i);
    expect(await readServers(configPath)).toEqual({ db: { command: "npx" } });
  });

  it("rejects --command on an HTTP Server (no transport switch in place)", async () => {
    const configPath = await writeConfig({ http: { url: "http://127.0.0.1:9/mcp" } });

    const result = await runMcpx(
      ["server", "update", "http", "--command", "npx"],
      { mcpConfig: configPath },
    );
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/remove|add|transport/i);
    expect(await readServers(configPath)).toEqual({
      http: { url: "http://127.0.0.1:9/mcp" },
    });
  });

  it("validates the updated entry before writing (bad URL leaves Config unchanged)", async () => {
    const configPath = await writeConfig({
      http: { url: "http://127.0.0.1:9/mcp" },
    });

    const result = await runMcpx(
      ["server", "update", "http", "--url", "ftp://example.com/mcp"],
      { mcpConfig: configPath },
    );
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/http or https/);
    expect(await readServers(configPath)).toEqual({
      http: { url: "http://127.0.0.1:9/mcp" },
    });
  });

  it("rejects invalid JSON for --args before writing", async () => {
    const configPath = await writeConfig({ db: { command: "npx" } });

    const result = await runMcpx(
      ["server", "update", "db", "--args", "not-json"],
      { mcpConfig: configPath },
    );
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr).toMatch(/Invalid JSON for --args/);
    expect(await readServers(configPath)).toEqual({ db: { command: "npx" } });
  });
});
