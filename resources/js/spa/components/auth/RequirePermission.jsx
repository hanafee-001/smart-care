// import { can } from "../utils/permission";
import { useAuth } from "../../context/AuthContext";

export default function RequirePermission({ permission, children }) {
    const { user } = useAuth();

    if (!user) return null;

    if (!user.permissions.includes(permission)) {
        return <div>Access Denied</div>;
    }

    return children;
}
