import { createReadStream, statSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Connect } from "vite";
import {
  CHARACTER_ASSET_URL_PREFIX,
  resolveCharacterAssetRequest,
} from "./characterAssetGuard";

function isRegularFile(absolutePath: string): boolean {
  return statSync(absolutePath, { throwIfNoEntry: false })?.isFile() ?? false;
}

function endWithStatus(res: ServerResponse, statusCode: number): void {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.end(statusCode === 400 ? "Bad Request" : "Forbidden");
}

/**
 * Dev-server middleware that serves character sprites and metadata from `baseDir`.
 * Paths outside `baseDir` or with a disallowed extension are answered 403 (400 when the
 * URL encoding is malformed) and never reach `next()`. Missing files fall through.
 */
export function createCharacterAssetMiddleware(baseDir: string): Connect.NextHandleFunction {
  return (req: IncomingMessage, res: ServerResponse, next: Connect.NextFunction): void => {
    const url = req.url;
    if (!url || !url.startsWith(CHARACTER_ASSET_URL_PREFIX)) {
      next();
      return;
    }

    const resolution = resolveCharacterAssetRequest(baseDir, url, isRegularFile);
    switch (resolution.kind) {
      case "found":
        res.setHeader(
          "Content-Type",
          resolution.filePath.endsWith(".json") ? "application/json" : "image/png",
        );
        createReadStream(resolution.filePath).pipe(res);
        return;
      case "malformed":
        endWithStatus(res, 400);
        return;
      case "forbidden":
        endWithStatus(res, 403);
        return;
      case "missing":
        next();
        return;
    }
  };
}
