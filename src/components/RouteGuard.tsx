"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { toast } from "react-hot-toast";
import { logout } from "../store/authSlice";
import { isTokenExpired, getAccessToken } from "../utils/Auth";
import type { RootState } from "../types";

// Placeholder loading component (replace with your actual component)
const LoadingSpinner = () => <div>Loading...</div>;

const publicPaths = [
  "/client/login",
  "/employee/login",
  "/client/verify",
  "/",
  "/admin/login",
];

interface RouteGuardProps {
  children: React.ReactNode;
}

const RouteGuard: React.FC<RouteGuardProps> = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const [authorized, setAuthorized] = useState(false);
  const isAuthenticated = useSelector(
    (state: RootState) => state.auth.isAuthenticated
  );
  const loginType = useSelector((state: RootState) => state.auth.loginType);
  const user = useSelector((state: RootState) => state.auth.user);
  const accessToken = useSelector((state: RootState) => getAccessToken(state));

  // Memoize routeConfig to prevent recreation on every render
  const routeConfig = useMemo<
    Record<
      string,
      { prefix: string; defaultRedirect: string; allowedPublicPaths: string[] }
    >
  >(
    () => ({
      client: {
        prefix: "/client",
        defaultRedirect: "/client/project",
        allowedPublicPaths: ["/client/login", "/client/verify", "/"],
      },
      admin: {
        prefix: "/admin",
        defaultRedirect: "/admin/projects",
        allowedPublicPaths: ["/admin/login", "/"],
      },
      employee: {
        prefix: (() => {
          switch (user?.designation) {
            case "MANAGER":
              return "/manager";
            case "RESEARCHER":
              return "/researcher";
            case "EDITOR":
              return "/editor";
            case "TECHNICAL":
              return "/technical";
            case "BIOSTATISTICIAN":
              return "/biostatistician";
            case "SALES":
              return "/sales";
            default:
              return "";
          }
        })(),
        defaultRedirect: (() => {
          switch (user?.designation) {
            case "MANAGER":
              return "/manager/projects";
            case "RESEARCHER":
              return "/researcher/projects";
            case "EDITOR":
              return "/editor/projects";
            case "TECHNICAL":
              return "/technical/projects";
            case "BIOSTATISTICIAN":
              return "/biostatistician/projects";
            case "SALES":
              return "/sales/leads";
            default:
              return "/";
          }
        })(),
        allowedPublicPaths: ["/employee/login", "/"],
      },
    }),
    [user?.designation]
  );

  useEffect(() => {
    const path = pathname.split("?")[0];

    // Handle public paths
    if (publicPaths.includes(path)) {
      if (isAuthenticated && accessToken) {
        if (isTokenExpired(accessToken)) {
          dispatch(logout());
          setAuthorized(false);
          toast.error("Your session has expired. Please log in again.", {
            duration: 4000,
          });
          router.push("/");
          return;
        }

        // Check if the public path is allowed for the user's loginType
        const config = routeConfig[loginType || ""];
        if (!config || !config.allowedPublicPaths.includes(path)) {
          setAuthorized(false);
          router.push(config?.defaultRedirect || "/");
        } else {
          // Allow authenticated users to access allowed public paths (e.g., "/")
          setAuthorized(true);
        }
      } else {
        // Allow unauthenticated users to access public paths
        setAuthorized(true);
      }
      return;
    }

    // Check authentication and token validity for non-public paths
    if (!isAuthenticated || !accessToken || isTokenExpired(accessToken)) {
      dispatch(logout());
      setAuthorized(false);
      toast.error("Your session has expired. Please log in again.", {
        duration: 4000,
      });
      router.push("/");
      return;
    }

    // Handle authenticated user routing
    const config = routeConfig[loginType || ""];
    if (!config || !config.prefix) {
      dispatch(logout());
      setAuthorized(false);
      toast.error("Invalid user role. Please log in again.", {
        duration: 4000,
      });
      router.push("/");
      return;
    }

    if (!path.startsWith(config.prefix)) {
      router.push(config.defaultRedirect);
      setAuthorized(false);
    } else {
      setAuthorized(true);
    }
  }, [
    pathname,
    isAuthenticated,
    loginType,
    user,
    accessToken,
    dispatch,
    router,
    routeConfig,
  ]);

  // Show loading state during unauthorized access
  return authorized ? <>{children}</> : <LoadingSpinner />;
};

export default RouteGuard;
