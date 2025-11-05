// src/utils/rbac.ts
import { Permission, Role, NavSection, User, sections, rolePermissions } from "../types";

export const hasPermissions = (user: User | null, required?: Permission[]): boolean => {
  if (!user) return false;
  if (!required || required.length === 0) return true;

  const base = new Set<Permission>();

  // take roles[] if exists else fallback to single role
  const rolesList: Role[] = (user as any).roles && Array.isArray((user as any).roles) && (user as any).roles.length > 0
    ? (user as any).roles
    : [user.role];

  rolesList.forEach((r: Role) => {
    (rolePermissions[r] || []).forEach((p: Permission) => base.add(p));
  });

  (user.permissions || []).forEach((p: Permission) => base.add(p));
  return required.every((p) => base.has(p));
};

export const inAllowedRoles = (user: User | null, allowed?: Role[]) => {
  if (!user) return false;
  if (!allowed || allowed.length === 0) return true;
  const rolesList: Role[] = (user as any).roles && Array.isArray((user as any).roles) && (user as any).roles.length > 0
    ? (user as any).roles
    : [user.role];
  return rolesList.some(r => allowed.includes(r));
};

export const filterSectionsForUser = (user: User | null, data: NavSection[]) => {
  if (!user) return [];
  return data
    .filter((sec) => inAllowedRoles(user, sec.roles))
    .map((sec) => ({
      ...sec,
      items: (sec.items || []).filter(
        (it) => inAllowedRoles(user, it.roles) && hasPermissions(user, it.permissions)
      ),
    }))
    .filter((sec) => sec.items.length > 0);
};
