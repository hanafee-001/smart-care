export function hasRole(user, role) {
    if (!user) return false;

    return user.roles.includes(role);
}

export function hasPermission(user, permission) {
    if (!user) return false;

    return user.permissions.includes(permission);
}
// if (can(user, "knowledge.create")) {
//    // show button
// }
