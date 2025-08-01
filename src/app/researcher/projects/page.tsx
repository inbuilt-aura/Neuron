"use client";

import { useState, useCallback } from "react";
import { useSelector } from "react-redux";
import Header from "@/src/components/sale/header";
import Metrics from "@/src/components/sale/metrics";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import type { RootState } from "../../../store/store";
import type React from "react";
import { useGetUserProfileQuery } from "@/src/store/apiSlice";
import { useGetResearcherProjectStatsQuery } from "@/src/store/researcher/researcherApiSlice";
import { ResearcherTable } from "../../../components/researcher/researcher-table";

type MetricKeys =
  | "Alloted Papers"
  | "In Peer Review"
  | "Upcoming Milestone"
  | "Pending Messages";

const Dashboard = () => {
  const userId = useSelector(
    (state: RootState) => state.auth.user?.id as string | undefined
  );
  const [selectedMetric, setSelectedMetric] =
    useState<MetricKeys>("Alloted Papers");
  const [searchQuery, setSearchQuery] = useState("");

  // Initialize userName with an empty string or from userProfile if available
  const { data: userProfile, isLoading: profileLoading } =
    useGetUserProfileQuery();
  const userName = userProfile?.firstName || "";

  const {
    data: leadStats,
    isLoading: statsLoading,
    refetch: refetchStats,
  } = useGetResearcherProjectStatsQuery(userId ?? "", {
    skip: !userId,
  });

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value);
  };

  const handleStatsUpdated = useCallback(async () => {
    // Refetch stats when table data changes
    if (userId) {
      try {
        await refetchStats();
      } catch (error) {
        console.error("Failed to update stats:", error);
      }
    }
  }, [userId, refetchStats]);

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
              { label: "Alloted Papers", value: leadStats?.alloted ?? 0 },
              {
                label: "In Peer Review",
                value: leadStats?.alloted_review ?? 0,
              },
              {
                label: "Upcoming Milestone",
                value: leadStats?.upcoming_milestones ?? 0,
              },
              { label: "Pending Messages", value: leadStats?.pending ?? 0 },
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

      {/* Researcher Table Component */}
      {userId && (
        <div className="px-4">
          <ResearcherTable
            selectedMetric={selectedMetric}
            researcherId={userId}
            searchQuery={searchQuery}
            onStatsUpdated={handleStatsUpdated}
          />
        </div>
      )}
    </div>
  );
};

export default Dashboard;
