import { it, expect, vi, beforeEach } from "vitest";
import sharp from "sharp";
import { HttpError } from "../src/lib/errors";
import { imageOrigin } from "../src/lib/images";
import { POST } from "../src/app/api/admin/images/route";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), put: vi.fn() }));
vi.mock("@vercel/blob", () => ({ put: mocks.put }));
vi.mock("../src/lib/security", async () => {
  const {HttpError} = await import("../src/lib/errors");
  return {
    HttpError, checkOrigin: vi.fn(), requireAdmin: mocks.auth, rateLimit: vi.fn(),
    apiError: (error: {status:number}) => Response.json({}, {status:error.status || 503}),
  };
});

beforeEach(() => {
  mocks.auth.mockResolvedValue("admin");
  mocks.put.mockImplementation(async (name: string) => ({ url: imageOrigin + "/" + name }));
});

function upload(type:string, body:BodyInit) {
  return POST(new Request("https://gmt.example/api/admin/images", {
    method:"POST", headers:{"content-type":type}, body,
  }));
}

it("requires an administrator before accepting bytes",async () => {
  mocks.auth.mockRejectedValueOnce(new HttpError(403,"Admin required"));
  expect((await upload("image/jpeg","")).status).toBe(403);
  expect(mocks.put).not.toHaveBeenCalled();
});

it("refuses active formats, mislabeled data and excessive sizes", async () => {
  expect((await upload("image/svg+xml","<svg/>")).status).toBe(415);
  expect((await upload("image/png","invalid")).status).toBe(400);
  expect((await upload("image/jpeg", new Uint8Array(4 * 1024 * 1024 + 1))).status).toBe(413);
  expect(mocks.put).not.toHaveBeenCalled();
});

it("only sends the re-encoded WebP to the public store", async () => {
  const original = await sharp({create:{width:8,height:8,channels:3,background:"white"}})
    .withMetadata().png().toBuffer();
  const response = await upload("image/png",new Uint8Array(original));
  expect(response.status).toBe(201);
  const [name, bytes, options] = mocks.put.mock.calls[0];
  expect(name).toMatch(/^uploads\/[a-f0-9-]+\.webp$/);
  expect(options.allowOverwrite).toBe(false);
  const metadata = await sharp(bytes).metadata();
  expect(metadata.format).toBe("webp");
  expect(metadata.exif).toBeUndefined();
});

vi.mock("../src/lib/community-models",()=>({Audit:{create:vi.fn(async()=>({updateOne:vi.fn()}))}}));
