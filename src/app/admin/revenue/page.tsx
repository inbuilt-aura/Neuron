"use client";

import { useState, useCallback } from "react";
import Header from "@/src/components/sale/header";
import Metrics from "@/src/components/sale/metrics";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import type React from "react";
import { useGetUserProfileQuery } from "@/src/store/apiSlice";
import { useGetRevenueStatsQuery } from "@/src/store/admin/adminApiSlice";
import { RevenueTable } from "../../../../src/components/admin/revenue-table";

type MetricKeys = "Total Revenue" | "Received Payment" | "Pending Payments";

const RevenueDashboard = () => {
  const [selectedMetric, setSelectedMetric] =
    useState<MetricKeys>("Total Revenue");
  const [searchQuery, setSearchQuery] = useState("");

  // Initialize userName with an empty string or from userProfile if available
  const { data: userProfile, isLoading: profileLoading } =
    useGetUserProfileQuery();
  const userName = userProfile?.firstName || "";

  const {
    data: revenueStats,
    isLoading: statsLoading,
    refetch: refetchStats,
  } = useGetRevenueStatsQuery();

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value);
  };

  const handleStatsUpdated = useCallback(async () => {
    try {
      await refetchStats();
    } catch (error) {
      console.error("Failed to update stats:", error);
    }
  }, [refetchStats]);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <div className="md:block hidden">
        <Header
          title={
            profileLoading
              ? "Welcome Back 👋"
              : `Welcome Back, ${userName.toUpperCase()} 👋`
          }
          subtitle="Here's what's happening with your revenue,"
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
              { label: "Total Revenue", value: revenueStats?.total ?? 0 },
              { label: "Received Payment", value: revenueStats?.received ?? 0 },
              { label: "Pending Payments", value: revenueStats?.pending ?? 0 },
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
            placeholder="Search by name or requirement"
            className="pl-10 w-full bg-[#FFFFFF] border-[1px] border-[#E0E0E0]"
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      {/* Revenue Table Component */}
      <div className="px-4">
        <RevenueTable
          searchQuery={searchQuery}
          selectedMetric={selectedMetric}
          onStatsUpdated={handleStatsUpdated}
        />
      </div>
    </div>
  );
};

export default RevenueDashboard;
