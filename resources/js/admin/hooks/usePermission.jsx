import { usePage } from "@inertiajs/react";

export default function usePermission() {
    const { props } = usePage();

    const user = props?.auth?.user || null;
    const roles = user?.roles || [];
    const permissions = user?.permissions || [];

    const hasRole = (role) => {
        return roles.includes(role);
    };

    const hasAnyRole = (roleList = []) => {
        return roleList.some((role) => roles.includes(role));
    };

    const can = (permission) => {
        if (!permission) return true;
        if (roles.includes("super-admin")) return true;

        return permissions.includes(permission);
    };

    const canAny = (permissionList = []) => {
        if (roles.includes("super-admin")) return true;

        return permissionList.some((permission) =>
            permissions.includes(permission)
        );
    };

    return {
        user,
        roles,
        permissions,
        hasRole,
        hasAnyRole,
        can,
        canAny,
    };
}