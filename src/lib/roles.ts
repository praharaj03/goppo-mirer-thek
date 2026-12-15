export const roles = ["super_admin", "admin", "editor", "moderator", "analyst"] as const;
export type Role = (typeof roles)[number];
export type Permission = "overview" | "edit" | "moderate" | "analytics" | "manage" | "roles";
const grants: Record<Role, Permission[]> = {
  super_admin: ["overview", "edit", "moderate", "analytics", "manage", "roles"],
  admin: ["overview", "edit", "moderate", "analytics", "manage"],
  editor: ["overview", "edit"],
  moderator: ["overview", "moderate"],
  analyst: ["overview", "analytics"],
};
export function allows(role: unknown, permission: Permission): role is Role {
  return typeof role === "string" && Object.hasOwn(grants, role) && grants[role as Role].includes(permission);
}
