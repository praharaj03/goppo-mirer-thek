import { audited } from "@/lib/audit";
import { readJson } from "@/lib/request";
import { clerkClient } from "@clerk/nextjs/server";
import { z } from "zod";
import { apiError, checkOrigin, HttpError, rateLimit, requireAdmin } from "@/lib/security";
export async function GET() {
  try {
    await requireAdmin("roles");
    const clerk = await clerkClient();
    const result = await clerk.users.getUserList({ limit: 100 });
    return Response.json({
      total: result.totalCount,
      users: result.data.map((u) => ({
        id: u.id,
        name: [u.firstName, u.lastName].filter(Boolean).join(" "),
        email: u.emailAddresses.find((e) => e.id === u.primaryEmailAddressId)?.emailAddress || "",
        role: u.publicMetadata.role || "member",
      })),
    });
  } catch (e) {
    return apiError(e);
  }
}
export async function PATCH(request: Request) {
  try {
    checkOrigin(request);
    const admin = await requireAdmin("roles");
    await rateLimit(`roles:${admin}`, 10);
    const body = z
      .object({
        userId: z.string().regex(/^user_[a-zA-Z0-9]+$/),
        role: z.enum(["admin", "member", "editor", "moderator", "analyst", "super_admin"]),
      })
      .parse(await readJson(request));
    if (
      body.userId === admin ||
      (process.env.ADMIN_USER_IDS || "")
        .split(",")
        .map((v) => v.trim())
        .includes(body.userId)
    )
      throw new HttpError(400, "Ask another administrator to change your role.");
    const clerk = await clerkClient();
    const old = await clerk.users.getUser(body.userId);
    await audited(
      admin,
      "role",
      body.userId,
      { role: String(old.publicMetadata.role || "member") },
      { role: body.role },
      () => clerk.users.updateUserMetadata(body.userId, { publicMetadata: { role: body.role } }),
    );
    return Response.json({ saved: true });
  } catch (e) {
    return apiError(e);
  }
}
