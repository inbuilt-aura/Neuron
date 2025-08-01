"use client";

import { useState, useCallback } from "react";
import Header from "@/src/components/sale/header";
import Metrics from "@/src/components/sale/metrics";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import type React from "react";
import { useGetUserProfileQuery } from "@/src/store/apiSlice";
import { useGetProjectStatsQuery } from "@/src/store/admin/adminApiSlice";
import { AdminTable } from "../../../../src/components/admin/admin-table";

type MetricKeys =
  | "Total Projects"
  | "Fast Track Project" // Fixed: was "Fat Track Project"
  | "Completed"
  | "Yet to Assign";

const Dashboard = () => {
  const [selectedMetric, setSelectedMetric] =
    useState<MetricKeys>("Total Projects");
  const [searchQuery, setSearchQuery] = useState("");

  // Initialize userName with an empty string or from userProfile if available
  const { data: userProfile, isLoading: profileLoading } =
    useGetUserProfileQuery();
  const userName = userProfile?.firstName || "";

  const {
    data: leadStats,
    isLoading: statsLoading,
    refetch: refetchStats,
  } = useGetProjectStatsQuery(); // Removed undefined and skip condition

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value);
  };

  const handleStatsUpdated = useCallback(async () => {
    try {
      await refetchStats();
    } catch (error) {
      console.error("Failed to update stats:", error);
    }
  }, [refetchStats]); // Removed userId dependency

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <div className="md:block hidden">
        <Header
          title={
            profileLoading
              ? "Welcome Back 👋"
              : `Welcome Back, ${userName.toUpperCase()} 👋`
          }
          subtitle="Here's what's happening with your team,"
          extraContent={
            <>
              <h2 className="text-lg font-semibold">Overview</h2>
            </>
          }
        />
        {statsLoading ? (
          <div>Loading stats...</div>
        ) : (
          <Metrics
            metrics={[
              { label: "Total Projects", value: leadStats?.total ?? 0 },
              {
                label: "Fast Track Project", // Fixed: was "Fat Track Project"
                value: leadStats?.fast_track ?? 0,
              },
              {
                label: "Completed",
                value: leadStats?.completed ?? 0,
              },
              { label: "Yet to Assign", value: leadStats?.assess ?? 0 },
            ]}
            selectedMetric={selectedMetric}
            setSelectedMetric={setSelectedMetric}
          />
        )}
      </div>

      {/* Mobile view */}
      <div className="md:hidden p-4 pt-[100px]">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Overview</h2>
        </div>
      </div>

      {/* Search bar */}
      <div className="px-4 pb-4">
        <div className="relative w-full md:w-[25rem] ml-auto">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transform text-[#8C8E90]" />
          <Input
            placeholder="Search by name or mobile number"
            className="pl-10 w-full bg-[#FFFFFF] border-[1px] border-[#E0E0E0]"
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      {/* Admin Table Component */}
      <div className="px-4">
        <AdminTable
          searchQuery={searchQuery}
          selectedMetric={selectedMetric}
          onStatsUpdated={handleStatsUpdated}
        />
      </div>
    </div>
  );
};

export default Dashboard;
