import { describe, expect, it } from "bun:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Writable } from "node:stream";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createCharacterAssetMiddleware } from "../lib/characterAssetMiddleware";

const CHARACTERS_DIR = join(dirname(fileURLToPath(import.meta.url)), "../../src/assets/characters");

interface IRecordedResponse {
  readonly res: ServerResponse;
  readonly statusCode: () => number;
  readonly body: () => string;
  readonly finished: Promise<void>;
}

function recordResponse(): IRecordedResponse {
  const chunks: Buffer[] = [];
  const headers: Record<string, string> = {};
  const sink = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      chunks.push(chunk);
      callback();
    },
  });
  const finished = new Promise<void>((resolve) => {
    sink.once("finish", () => {
      resolve();
    });
  });
  const fake = Object.assign(sink, {
    statusCode: 200,
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name: string) {
      return headers[name.toLowerCase()];
    },
  });
  return {
    res: fake as unknown as ServerResponse,
    statusCode: () => fake.statusCode,
    body: () => Buffer.concat(chunks).toString("utf8"),
    finished,
  };
}

function request(url: string): IncomingMessage {
  return { url } as unknown as IncomingMessage;
}

describe("character asset middleware containment", () => {
  const middleware = createCharacterAssetMiddleware(CHARACTERS_DIR);

  it("answers 403 and never calls next for a plain traversal", () => {
    // Arrange
    const recorded = recordResponse();
    let nextCalls = 0;

    // Act
    middleware(request("/assets/characters/../../../package.json"), recorded.res, () => {
      nextCalls += 1;
    });

    // Assert
    expect(recorded.statusCode()).toBe(403);
    expect(recorded.body()).toBe("Forbidden");
    expect(nextCalls).toBe(0);
  });

  it("answers 403 and never calls next for a URL-encoded traversal", () => {
    // Arrange
    const recorded = recordResponse();
    let nextCalls = 0;

    // Act
    middleware(request("/assets/characters/%2e%2e%2f%2e%2e%2f%2e%2e%2fpackage.json"), recorded.res, () => {
      nextCalls += 1;
    });

    // Assert
    expect(recorded.statusCode()).toBe(403);
    expect(nextCalls).toBe(0);
  });

  it("answers 400 and never calls next for malformed encoding", () => {
    // Arrange
    const recorded = recordResponse();
    let nextCalls = 0;

    // Act
    middleware(request("/assets/characters/%E0%A4%A.png"), recorded.res, () => {
      nextCalls += 1;
    });

    // Assert
    expect(recorded.statusCode()).toBe(400);
    expect(nextCalls).toBe(0);
  });

  it("serves a valid asset with the image content type", async () => {
    // Arrange
    const recorded = recordResponse();
    let nextCalls = 0;

    // Act
    middleware(request("/assets/characters/aurelia/aurelia_main.png"), recorded.res, () => {
      nextCalls += 1;
    });
    await recorded.finished;

    // Assert
    expect(recorded.res.getHeader("Content-Type")).toBe("image/png");
    expect(recorded.body().length).toBeGreaterThan(0);
    expect(nextCalls).toBe(0);
  });

  it("passes requests outside the character prefix to next", () => {
    // Arrange
    const recorded = recordResponse();
    let nextCalls = 0;

    // Act
    middleware(request("/assets/other/file.png"), recorded.res, () => {
      nextCalls += 1;
    });

    // Assert
    expect(nextCalls).toBe(1);
  });
});
