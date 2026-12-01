import axios from "axios";
import { useAuth } from "../context/AuthContext";

export default function useAuthUser() {
    const { setUser } = useAuth();

    const loadUser = async () => {
        try {
            const res = await axios.get("/api/me");

            setUser(res.data);

            return res.data;
        } catch (error) {
            setUser(null);
            return null;
        }
    };

    return { loadUser };
}
