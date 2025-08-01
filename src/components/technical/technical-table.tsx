"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "react-hot-toast";
import { format } from "date-fns";
import {
  useGetActiveProjectsQuery,
  useGetPapersInReviewQuery,
  useGetPaperMilestonesQuery,
  useGetPaperPendingMessagesQuery,
} from "@/src/store/technical/technicalAPiSlice";
import { AddNoteModal } from "./add-note";
import { AddMilestoneModal } from "./milestone-model";

// Define proper types for the data
interface Paper {
  id: number;
  name: string;
  requirements: string;
  edd: string;
  status?: string;
  review_submit_date?: string;
}

interface UpcomingMilestone {
  dueDate: string;
  description: string;
  id: number;
  name: string;
  requirements: string;
  edd: string;
}

interface PendingMessage {
  name: string;
  requirements: string;
  edd: string;
  id: number;
  message: string;
}

// Keep track of recently updated items
interface UpdatedItem {
  id: number;
  timestamp: number;
}

type MetricKeys =
  | "Alloted Papers"
  | "In Peer Review"
  | "Upcoming Milestone"
  | "Pending Messages";

interface BiostatTableProps {
  technicalId: string;
  searchQuery: string;
  selectedMetric: MetricKeys;
  onStatsUpdated?: () => void;
}

export function TechnicalTable({
  technicalId,
  searchQuery,
  selectedMetric,
  onStatsUpdated,
}: BiostatTableProps) {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [updatedItems, setUpdatedItems] = useState<UpdatedItem[]>([]);
  const itemsPerPage = 5;
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [isAddNoteModalOpen, setIsAddNoteModalOpen] = useState(false);
  const [currentProjectId, setCurrentProjectId] = useState<string>("");
  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);

  // Reset pagination when selected metric changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedMetric]);

  // Load updated items from localStorage on component mount
  useEffect(() => {
    const savedItems = localStorage.getItem("updatedItems");
    if (savedItems) {
      try {
        const parsedItems = JSON.parse(savedItems);
        setUpdatedItems(parsedItems);
      } catch (e) {
        console.error("Failed to parse updated items from localStorage", e);
      }
    }
  }, []);

  // API queries for different metrics
  const {
    data: activePapers = [],
    isLoading: isActiveLoading,
    error: activeError,
    refetch: refetchActivePapers,
  } = useGetActiveProjectsQuery(technicalId, {
    skip: selectedMetric !== "Alloted Papers",
  });

  const {
    data: inReviewPapers = [],
    isLoading: isInReviewLoading,
    error: inReviewError,
    refetch: refetchInReview,
  } = useGetPapersInReviewQuery(technicalId, {
    skip: selectedMetric !== "In Peer Review",
  });

  const {
    data: upcomingMilestones = [],
    isLoading: isMilestonesLoading,
    error: milestonesError,
    refetch: refetchMilestones,
  } = useGetPaperMilestonesQuery(technicalId, {
    skip: selectedMetric !== "Upcoming Milestone",
  });

  const {
    data: pendingMessages = [],
    isLoading: isPendingMessagesLoading,
    error: pendingMessagesError,
    refetch: refetchPendingMessages,
  } = useGetPaperPendingMessagesQuery(technicalId, {
    skip: selectedMetric !== "Pending Messages",
  });

  // Handle API errors
  useEffect(() => {
    if (activeError && selectedMetric === "Alloted Papers") {
      toast.error("Failed to fetch active papers");
    }
    if (inReviewError && selectedMetric === "In Peer Review") {
      toast.error("Failed to fetch papers in review");
    }
    if (milestonesError && selectedMetric === "Upcoming Milestone") {
      toast.error("Failed to fetch upcoming milestones");
    }
    if (pendingMessagesError && selectedMetric === "Pending Messages") {
      toast.error("Failed to fetch pending messages");
    }
  }, [
    activeError,
    inReviewError,
    milestonesError,
    pendingMessagesError,
    selectedMetric,
  ]);

  // Function to mark an item as updated
  const markItemAsUpdated = useCallback((id: number) => {
    setUpdatedItems((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      return [...filtered, { id, timestamp: Date.now() }];
    });
  }, []);

  useEffect(() => {
    // Save updated items to localStorage whenever they change
    if (updatedItems.length > 0) {
      localStorage.setItem("updatedItems", JSON.stringify(updatedItems));
    }
  }, [updatedItems]);

  // Function to refetch all data
  const refetchAllData = useCallback(async (): Promise<void> => {
    try {
      const refetchPromises = [];
      if (selectedMetric === "Alloted Papers") {
        refetchPromises.push(refetchActivePapers());
      }
      if (selectedMetric === "In Peer Review") {
        refetchPromises.push(refetchInReview());
      }
      if (selectedMetric === "Upcoming Milestone") {
        refetchPromises.push(refetchMilestones());
      }
      if (selectedMetric === "Pending Messages") {
        refetchPromises.push(refetchPendingMessages());
      }

      if (refetchPromises.length > 0) {
        const results = await Promise.allSettled(refetchPromises);
        const failedRefetches = results.filter(
          (result) => result.status === "rejected"
        );
        if (failedRefetches.length > 0) {
          console.error("Some refetch operations failed:", failedRefetches);
        }
      }

      if (onStatsUpdated) {
        await onStatsUpdated();
      }

      toast.success("Data refreshed successfully");
    } catch (error) {
      console.error("Unexpected error during refetch:", error);
      toast.error("Failed to refresh data");
    }
  }, [
    selectedMetric,
    refetchActivePapers,
    refetchInReview,
    refetchMilestones,
    refetchPendingMessages,
    onStatsUpdated,
  ]);

  // Determine loading state
  const isLoading = useMemo(() => {
    if (selectedMetric === "Alloted Papers") {
      return isActiveLoading;
    }
    if (selectedMetric === "In Peer Review") {
      return isInReviewLoading;
    }
    if (selectedMetric === "Upcoming Milestone") {
      return isMilestonesLoading;
    }
    if (selectedMetric === "Pending Messages") {
      return isPendingMessagesLoading;
    }
    return false;
  }, [
    selectedMetric,
    isActiveLoading,
    isInReviewLoading,
    isMilestonesLoading,
    isPendingMessagesLoading,
  ]);

  // Get table headers based on selected metric
  const getTableHeaders = (): string[] => {
    const baseHeaders = ["Sr. No.", "Name", "Requirement", "EDD"];

    if (selectedMetric === "In Peer Review") {
      return [...baseHeaders, "Submitted for Review", "Action"];
    } else if (selectedMetric === "Pending Messages") {
      return [...baseHeaders, "Message", "Action"];
    } else {
      return [...baseHeaders, "Action"];
    }
  };

  // Get filtered data based on selected metric and search query
  const filteredData = useMemo(() => {
    let data: (Paper | UpcomingMilestone | PendingMessage)[] = [];

    if (selectedMetric === "Alloted Papers") {
      data = activePapers as Paper[];
    } else if (selectedMetric === "In Peer Review") {
      data = inReviewPapers as Paper[];
    } else if (selectedMetric === "Upcoming Milestone") {
      data = upcomingMilestones as UpcomingMilestone[];
    } else if (selectedMetric === "Pending Messages") {
      data = pendingMessages as PendingMessage[];
    }

    // Apply search filter
    if (searchQuery && data.length > 0) {
      data = data.filter((item) => {
        const name = item.name?.toLowerCase() || "";
        const requirements = item.requirements?.toLowerCase() || "";
        const query = searchQuery.toLowerCase();
        return name.includes(query) || requirements.includes(query);
      });
    }

    // Sort data to move recently updated items to the top
    if (updatedItems.length > 0 && data.length > 0) {
      const updateMap = new Map(
        updatedItems.map((item) => [item.id, item.timestamp])
      );
      return [...data].sort((a, b) => {
        const aTimestamp = updateMap.get(a.id) || 0;
        const bTimestamp = updateMap.get(b.id) || 0;
        return bTimestamp - aTimestamp;
      });
    }

    return data;
  }, [
    selectedMetric,
    searchQuery,
    activePapers,
    inReviewPapers,
    upcomingMilestones,
    pendingMessages,
    updatedItems,
  ]);

  // Paginate the data
  const paginatedData = useMemo(() => {
    return filteredData.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredData, currentPage, itemsPerPage]);

  // Format date helper
  const formatDate = (dateString: string | null | undefined): string => {
    if (!dateString) return "N/A";
    try {
      return format(new Date(dateString), "dd/MM/yyyy");
    } catch {
      return "Invalid Date";
    }
  };

  // Action handlers
  const handleChat = (paperId: number) => {
    markItemAsUpdated(paperId);
    router.push(`/technical/communication`);
  };

  const handleAddMilestone = (paperId: number) => {
    markItemAsUpdated(paperId);
    setCurrentProjectId(paperId.toString());
    setMilestoneModalOpen(true);
  };

  const handleSendToBiostatistician = (paperId: number) => {
    markItemAsUpdated(paperId);
    toast.success(`Paper ${paperId} sent to biostatistician`);
    refetchAllData();
  };

  const handleSendToTechnicalPerson = (paperId: number) => {
    markItemAsUpdated(paperId);
    toast.success(`Paper ${paperId} sent to technical person`);
    refetchAllData();
  };

  const handleReply = (paperId: number) => {
    markItemAsUpdated(paperId);
    router.push(`/technical/communication`);
  };

  const handleViewProjectDetails = (paperId: string) => {
    markItemAsUpdated(Number.parseInt(paperId));
    router.push(`/technical/projects/${paperId}`);
  };

  const handleAddNote = (paperId: number) => {
    setSelectedProjectId(paperId.toString());
    setIsAddNoteModalOpen(true);
  };

  const handleNoteAdded = () => {
    markItemAsUpdated(Number.parseInt(selectedProjectId));
    refetchAllData();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" onClick={refetchAllData}>
          Refresh Data
        </Button>
      </div>

      <Card>
        <Table>
          <TableHeader className="bg-[#F9F9FD]">
            <TableRow>
              {getTableHeaders().map((header, index) => (
                <TableHead key={index}>{header}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="bg-white">
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={getTableHeaders().length}
                  className="text-center py-4"
                >
                  Loading data...
                </TableCell>
              </TableRow>
            ) : paginatedData.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={getTableHeaders().length}
                  className="text-center py-4"
                >
                  No data found
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((item, index) => (
                <TableRow
                  key={`${selectedMetric}-${item.id}-${index}`}
                  className={
                    updatedItems.some((updated) => updated.id === item.id)
                      ? "bg-blue-50"
                      : ""
                  }
                >
                  <TableCell className="pl-4">
                    {(currentPage - 1) * itemsPerPage + index + 1}
                  </TableCell>
                  <TableCell className="font-semibold text-sm">
                    {item.name}
                  </TableCell>
                  <TableCell className="max-w-xs truncate">
                    {item.requirements || "No requirements"}
                  </TableCell>
                  <TableCell>
                    <span className="rounded-xl bg-[#EA343433] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#EA3434]">
                      {formatDate(item.edd)}
                    </span>
                  </TableCell>

                  {/* Submitted for Review column for In Peer Review */}
                  {selectedMetric === "In Peer Review" &&
                    "review_submit_date" in item && (
                      <TableCell>
                        <span className="rounded-xl bg-[#3B86F233] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#3B86F2]">
                          {formatDate(item.review_submit_date)}
                        </span>
                      </TableCell>
                    )}

                  {/* Message column for Pending Messages */}
                  {selectedMetric === "Pending Messages" &&
                    "message" in item && (
                      <TableCell className="max-w-xs truncate">
                        {item.message}
                      </TableCell>
                    )}

                  {/* Action column */}
                  <TableCell>
                    {selectedMetric === "Pending Messages" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-blue-500 hover:text-blue-700"
                        onClick={() => handleReply(item.id)}
                      >
                        Reply
                      </Button>
                    ) : (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() => handleChat(item.id)}
                          >
                            Chat
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() => handleAddMilestone(item.id)}
                          >
                            Add Milestone
                          </DropdownMenuItem>
                          {selectedMetric === "Alloted Papers" && (
                            <>
                              <DropdownMenuItem
                                className="cursor-pointer hover:bg-[#F4F3FF]"
                                onClick={() =>
                                  handleSendToBiostatistician(item.id)
                                }
                              >
                                Send to Biostatistician
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer hover:bg-[#F4F3FF]"
                                onClick={() =>
                                  handleSendToTechnicalPerson(item.id)
                                }
                              >
                                Send to Technical Person
                              </DropdownMenuItem>
                            </>
                          )}
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() =>
                              handleViewProjectDetails(item.id.toString())
                            }
                          >
                            View Project Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() => handleAddNote(item.id)}
                          >
                            Add Note
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {/* Pagination */}
      {filteredData.length > 0 && (
        <div className="border-[1px] border-[#E2E8F0] mt-2 rounded-lg">
          <div className="flex items-center justify-between p-4">
            <Button
              variant="outline"
              className="text-sm font-medium border-[1px] border-[#E0E0E0]"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <div className="text-sm font-medium text-black">
              Page {currentPage} of{" "}
              {Math.ceil(filteredData.length / itemsPerPage)}
            </div>
            <Button
              variant="outline"
              className="text-sm font-medium border-[1px] border-[#E0E0E0]"
              onClick={() =>
                setCurrentPage((p) =>
                  Math.min(Math.ceil(filteredData.length / itemsPerPage), p + 1)
                )
              }
              disabled={
                currentPage === Math.ceil(filteredData.length / itemsPerPage)
              }
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Modals */}
      <AddMilestoneModal
        open={milestoneModalOpen}
        onOpenChange={setMilestoneModalOpen}
        technicalId={technicalId}
        projectId={currentProjectId}
        onSuccess={refetchAllData}
      />
      <AddNoteModal
        isOpen={isAddNoteModalOpen}
        onClose={() => setIsAddNoteModalOpen(false)}
        projectId={selectedProjectId}
        technicalId={technicalId}
        onSuccess={handleNoteAdded}
      />
    </div>
  );
}
