"use client";

import type React from "react";

import { useState } from "react";
import { useSelector } from "react-redux";
import Header from "@/src/components/sale/header";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import type { RootState } from "@/src/store/store";
import { useGetUserProfileQuery } from "@/src/store/apiSlice";
import { PeerReviewTable } from "@/src/components/editor/peer-review-table";

const PeerReviewDashboard = () => {
  const userId = useSelector(
    (state: RootState) => state.auth.user?.id as string | undefined
  );
  const [searchQuery, setSearchQuery] = useState("");

  // Get user profile for the welcome message
  const { data: userProfile, isLoading: profileLoading } =
    useGetUserProfileQuery();
  const userName = userProfile?.firstName || "";

  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(event.target.value);
  };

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

      {/* Peer Review Table Component */}
      {userId && (
        <div className="px-4">
          <PeerReviewTable editorId={userId} searchQuery={searchQuery} />
        </div>
      )}
    </div>
  );
};

export default PeerReviewDashboard;
