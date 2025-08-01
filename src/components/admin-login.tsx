"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Eye, EyeOff } from "lucide-react";
import { useDispatch } from "react-redux";
import { toast } from "react-hot-toast";
import { setCredentials } from "../store/authSlice";
import { useLoginEmployeeMutation } from "../store/apiSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

export default function AdminLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const dispatch = useDispatch();
  const [loginEmployee] = useLoginEmployeeMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await loginEmployee({ email, password }).unwrap();
      if (response.user.designation !== "ADMIN") {
        toast.error("Access denied. This login is for admins only.", {
          duration: 4000,
        });
        return;
      }

      dispatch(
        setCredentials({
          user: response.user,
          token: response.token,
          loginType: "admin",
        })
      );

      // Set accessToken cookie for server-side validation
      document.cookie = `accessToken=${
        response.token.access.token
      }; path=/; max-age=${Math.floor(
        (new Date(response.token.access.expires).getTime() - Date.now()) / 1000
      )}; secure; samesite=strict`;

      toast.success("Login successful!", { duration: 4000 });
      router.push("/admin/projects");
    } catch {
      toast.error("Login failed. Please check your credentials.", {
        duration: 4000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="min-h-screen bg-gray-100 relative">
      <div className="absolute top-4 left-4">
        <Image src="/logo.png" alt="Neuron Logo" width={100} height={33} />
      </div>
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <div className="w-full max-w-md">
          <Card className="w-full">
            <CardHeader>
              <CardTitle className="text-3xl font-semibold text-left">
                Log In as Admin
              </CardTitle>
              <CardDescription>
                Enter your credentials to access your account
              </CardDescription>
              {/* Removed placeholder "Join us today" link as it's unimplemented */}
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="e.g. example@email.com"
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      onClick={togglePasswordVisibility}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      disabled={isLoading}
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Checkbox id="remember" disabled={isLoading} />
                    <Label htmlFor="remember" className="text-[#475467]">
                      Remember me
                    </Label>
                  </div>
                  {/* Link to a functional forgot password page or remove if unimplemented */}
                  <a
                    href="/forgot-password"
                    className="text-base font-semibold text-black hover:underline"
                  >
                    Forgot password?
                  </a>
                </div>
                <Button
                  type="submit"
                  className="w-full bg-[#0B4776] hover:bg-blue-700"
                  disabled={isLoading}
                >
                  {isLoading ? "Logging in..." : "Log In"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
