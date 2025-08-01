"use client";

import { useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { toast } from "react-hot-toast";
import { logout } from "../store/authSlice";
import { isTokenExpired, getAccessToken } from "../utils/Auth";
import type { RootState } from "../store/store";

interface PublicRouteProps {
  children: React.ReactNode;
}

const PublicRoute: React.FC<PublicRouteProps> = ({ children }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(
    (state: RootState) => state.auth.isAuthenticated
  );
  const loginType = useSelector((state: RootState) => state.auth.loginType);
  const user = useSelector((state: RootState) => state.auth.user);
  const accessToken = useSelector((state: RootState) => getAccessToken(state));

  // Memoize routeConfig to prevent recreation on every render
  const routeConfig = useMemo<
    Record<string, { prefix: string; defaultRedirect: string }>
  >(
    () => ({
      client: { prefix: "/client", defaultRedirect: "/client/project" },
      admin: { prefix: "/admin", defaultRedirect: "/admin/projects" },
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
      },
    }),
    [user?.designation]
  );

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;

    if (isTokenExpired(accessToken)) {
      dispatch(logout());
      toast.error("Your session has expired. Please log in again.", {
        duration: 4000,
      });
      router.push("/");
      return;
    }

    const config = routeConfig[loginType || ""];
    const redirectPath = config?.defaultRedirect || "/";
    router.push(redirectPath);
  }, [
    isAuthenticated,
    loginType,
    user,
    accessToken,
    dispatch,
    router,
    routeConfig,
  ]);

  if (isAuthenticated && accessToken && !isTokenExpired(accessToken)) {
    return null;
  }

  return <>{children}</>;
};

export default PublicRoute;
