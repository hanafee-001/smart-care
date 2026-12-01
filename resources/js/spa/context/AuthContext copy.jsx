import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const checkingRef = useRef(null);
    const didInitialCheckRef = useRef(false);

    const checkAuth = useCallback(async ({ force = false } = {}) => {
        if (checkingRef.current && !force) {
            return checkingRef.current;
        }

        checkingRef.current = (async () => {
            try {
                const response = await window.axios.get("/api/me");

                setUser(response.data);

                return response.data;
            } catch (error) {
                if (error.response?.status === 401) {
                    setUser(null);
                    return null;
                }

                if (error.response?.status === 429) {
                    console.warn("Check auth throttled: /api/me too many requests");
                    return null;
                }

                console.error("Check auth failed:", error);
                setUser(null);

                return null;
            } finally {
                setLoading(false);
                checkingRef.current = null;
            }
        })();

        return checkingRef.current;
    }, []);

    const login = async ({
        login,
        email,
        password,
        remember = false,
    }) => {
        await window.axios.get("/sanctum/csrf-cookie");

        const response = await window.axios.post("/login", {
            login: login || email || "",
            password,
            remember,
        });

        if (response.data?.user) {
            setUser(response.data.user);
            setLoading(false);

            return response.data;
        }

        const authUser = await checkAuth({ force: true });

        return {
            user: authUser,
            redirect_to: response.data?.redirect_to || "/dashboard",
        };
    };

    const hasPermission = useCallback(
        (permission) => {
            if (!user?.permissions) return false;

            return user.permissions.includes(permission);
        },
        [user]
    );

    const logout = async () => {
        try {
            await window.axios.post("/logout");
        } catch (error) {
            console.error("Logout failed:", error);
        } finally {
            setUser(null);
            setLoading(false);
        }
    };

    useEffect(() => {
        if (didInitialCheckRef.current) {
            return;
        }

        didInitialCheckRef.current = true;

        checkAuth();
    }, [checkAuth]);

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,
                loading,
                login,
                logout,
                checkAuth,
                hasPermission,
                isAuthenticated: !!user,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used within AuthProvider");
    }

    return context;
}