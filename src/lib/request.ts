import { HttpError } from "./errors";

export async function readBytes(request: Request, limit: number) {
  if (Number(request.headers.get("content-length")) > limit)
    throw new HttpError(413, "Request too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "A body is required.");
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new HttpError(413, "Request too large.");
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks, size);
  } finally {
    reader.releaseLock();
  }
}

export async function readJson(request: Request, limit = 64 * 1024): Promise<unknown> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
    throw new HttpError(415, "Send JSON.");
  const bytes = await readBytes(request, limit);
  try {
    // No client-specified operators, dotted paths, or prototype keys in nested documents.
    return JSON.parse(bytes.toString("utf8"), (key, value) => {
      if (key.startsWith("$") || key.includes(".") || ["__proto__", "prototype", "constructor"].includes(key))
        throw new Error("Invalid key");
      return value;
    });
  } catch {
    throw new HttpError(400, "Invalid JSON.");
  }
}
