import { Audit } from "./community-models";
type Summary = { status?: string; role?: string; published?: boolean; count?: number; fields?: string[] };
export async function audited<T>(
  actor: string,
  operation: string,
  target: string,
  before: Summary,
  after: Summary,
  run: () => Promise<T>,
) {
  const event = await Audit.create({ actor, operation, target, result: "started", before, after });
  try {
    const value = await run();
    await event.updateOne({ result: "success" });
    return value;
  } catch (e) {
    await event.updateOne({ result: "failure" });
    throw e;
  }
}
