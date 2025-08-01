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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "react-hot-toast";
import { format } from "date-fns";
import {
  useGetNewAllotedPapersQuery,
  useGetActiveAllotedPapersQuery,
  useGetReviewPapersQuery,
  useGetResearcherMilestonesQuery,
  useGetPendingMessagesQuery,
  useTransferToTechnicalMutation,
  useTransferToBiostatMutation,
  useMarkMilestoneDoneMutation,
  type ResearchPaper,
  type PendingMessage,
} from "@/src/store/researcher/researcherApiSlice";
import { AddMilestoneModal } from "./milestone-model";
import { PeerReviewModal } from "./peer-review-model";
import type { Milestone } from "../../types/index";
import { AddNoteModal } from "../../components/researcher/add-note-model";

type MetricKeys =
  | "Alloted Papers"
  | "In Peer Review"
  | "Upcoming Milestone"
  | "Pending Messages";

interface ResearcherTableProps {
  selectedMetric: MetricKeys;
  researcherId: string;
  searchQuery: string;
  onStatsUpdated?: () => void;
}

// Keep track of recently updated items
interface UpdatedItem {
  id: number;
  timestamp: number;
}

export function ResearcherTable({
  selectedMetric,
  researcherId,
  searchQuery,
  onStatsUpdated,
}: ResearcherTableProps) {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [allotedPaperTab, setAllotedPaperTab] = useState<"new" | "active">(
    "new"
  );
  const [updatedItems, setUpdatedItems] = useState<UpdatedItem[]>([]);
  const itemsPerPage = 5;
  // Inside your ResearcherTable component
  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);
  const [peerReviewModalOpen, setPeerReviewModalOpen] = useState(false);
  const [currentProjectId, setCurrentProjectId] = useState<string>("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [isAddNoteModalOpen, setIsAddNoteModalOpen] = useState(false);

  // Transfer and milestone mutations
  const [transferToTechnical, { isLoading: isTransferringToTechnical }] =
    useTransferToTechnicalMutation();
  const [transferToBiostat, { isLoading: isTransferringToBiostat }] =
    useTransferToBiostatMutation();
  const [markMilestoneDone, { isLoading: isMarkingDone }] =
    useMarkMilestoneDoneMutation();

  // Reset pagination when metric changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedMetric, allotedPaperTab]);

  // API queries for different metrics
  const {
    data: newAllotedPapers = [],
    isLoading: isNewAllotedLoading,
    error: newAllotedError,
    refetch: refetchNewAlloted,
  } = useGetNewAllotedPapersQuery(researcherId, {
    skip: !(selectedMetric === "Alloted Papers" && allotedPaperTab === "new"),
  });

  const {
    data: activeAllotedPapers = [],
    isLoading: isActiveAllotedLoading,
    error: activeAllotedError,
    refetch: refetchActiveAlloted,
  } = useGetActiveAllotedPapersQuery(researcherId, {
    skip: !(
      selectedMetric === "Alloted Papers" && allotedPaperTab === "active"
    ),
  });

  const {
    data: reviewPapers = [],
    isLoading: isReviewLoading,
    error: reviewError,
    refetch: refetchReview,
  } = useGetReviewPapersQuery(researcherId, {
    skip: selectedMetric !== "In Peer Review",
  });

  const {
    data: milestones = [],
    isLoading: isMilestonesLoading,
    error: milestonesError,
    refetch: refetchMilestones,
  } = useGetResearcherMilestonesQuery(researcherId, {
    skip: selectedMetric !== "Upcoming Milestone",
  });

  const {
    data: pendingMessages = [],
    isLoading: isPendingMessagesLoading,
    error: pendingMessagesError,
    refetch: refetchPendingMessages,
  } = useGetPendingMessagesQuery(researcherId, {
    skip: selectedMetric !== "Pending Messages",
  });

  // Handle API errors
  useEffect(() => {
    if (
      newAllotedError &&
      selectedMetric === "Alloted Papers" &&
      allotedPaperTab === "new"
    ) {
      toast.error("Failed to fetch new alloted papers");
    }
    if (
      activeAllotedError &&
      selectedMetric === "Alloted Papers" &&
      allotedPaperTab === "active"
    ) {
      toast.error("Failed to fetch active alloted papers");
    }
    if (reviewError && selectedMetric === "In Peer Review") {
      toast.error("Failed to fetch papers in review");
    }
    if (milestonesError && selectedMetric === "Upcoming Milestone") {
      toast.error("Failed to fetch upcoming milestones");
    }
    if (pendingMessagesError && selectedMetric === "Pending Messages") {
      toast.error("Failed to fetch pending messages");
    }
  }, [
    newAllotedError,
    activeAllotedError,
    reviewError,
    milestonesError,
    pendingMessagesError,
    selectedMetric,
    allotedPaperTab,
  ]);

  // Function to mark an item as updated
  const markItemAsUpdated = useCallback((id: number) => {
    setUpdatedItems((prev) => {
      // Remove the item if it already exists
      const filtered = prev.filter((item) => item.id !== id);
      // Add the item with the current timestamp
      return [...filtered, { id, timestamp: Date.now() }];
    });
  }, []);

  // Function to refetch all data
  const refetchAllData = useCallback(async (): Promise<void> => {
    try {
      const refetchPromises = [];

      // Only refetch queries that are currently active (not skipped)
      if (selectedMetric === "Alloted Papers" && allotedPaperTab === "new") {
        refetchPromises.push(refetchNewAlloted());
      }

      if (selectedMetric === "Alloted Papers" && allotedPaperTab === "active") {
        refetchPromises.push(refetchActiveAlloted());
      }

      if (selectedMetric === "In Peer Review") {
        refetchPromises.push(refetchReview());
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

      // Call onStatsUpdated to update the stats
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
    allotedPaperTab,
    refetchNewAlloted,
    refetchActiveAlloted,
    refetchReview,
    refetchMilestones,
    refetchPendingMessages,
    onStatsUpdated,
  ]);

  // Determine loading state
  const isLoading = useMemo(() => {
    if (selectedMetric === "Alloted Papers") {
      return allotedPaperTab === "new"
        ? isNewAllotedLoading
        : isActiveAllotedLoading;
    }
    if (selectedMetric === "In Peer Review") return isReviewLoading;
    if (selectedMetric === "Upcoming Milestone") return isMilestonesLoading;
    if (selectedMetric === "Pending Messages") return isPendingMessagesLoading;
    return false;
  }, [
    selectedMetric,
    allotedPaperTab,
    isNewAllotedLoading,
    isActiveAllotedLoading,
    isReviewLoading,
    isMilestonesLoading,
    isPendingMessagesLoading,
  ]);

  // Get table headers based on selected metric
  const getTableHeaders = (): string[] => {
    switch (selectedMetric) {
      case "Alloted Papers":
        return ["Sr. No.", "Name", "Requirement", "EDD", "Action"];
      case "In Peer Review":
        return [
          "Sr. No.",
          "Name",
          "Requirement",
          "EDD",
          "Submitted for Review",
          "Action",
        ];
      case "Upcoming Milestone":
        return [
          "Sr. No.",
          "Name",
          "Requirement",
          "EDD",
          "Milestone",
          "Current EDD",
          "Action",
        ];
      case "Pending Messages":
        return ["Sr. No.", "Name", "Requirement", "EDD", "Message", "Action"];
      default:
        return ["Sr. No.", "Name", "Action"];
    }
  };

  // Get filtered data based on selected metric and search query
  const filteredData = useMemo(() => {
    let data: (ResearchPaper | Milestone | PendingMessage)[] = [];

    if (selectedMetric === "Alloted Papers") {
      data = allotedPaperTab === "new" ? newAllotedPapers : activeAllotedPapers;
    } else if (selectedMetric === "In Peer Review") {
      data = reviewPapers;
    } else if (selectedMetric === "Upcoming Milestone") {
      data = milestones;
    } else if (selectedMetric === "Pending Messages") {
      data = pendingMessages;
    }

    // Apply search filter
    if (searchQuery && data.length > 0) {
      data = data.filter((item) => {
        if ("name" in item) {
          const name = item.name?.toLowerCase() || "";
          const requirements = item.requirements?.toLowerCase() || "";
          const query = searchQuery.toLowerCase();
          return name.includes(query) || requirements.includes(query);
        }
        return false;
      });
    }

    // Sort data to move recently updated items to the top
    if (updatedItems.length > 0 && data.length > 0) {
      // Create a map of item IDs to their update timestamps
      const updateMap = new Map(
        updatedItems.map((item) => [item.id, item.timestamp])
      );

      // Sort the data
      return [...data].sort((a, b) => {
        const aId = "id" in a ? a.id : 0;
        const bId = "id" in b ? b.id : 0;

        const aTimestamp = updateMap.get(aId) || 0;
        const bTimestamp = updateMap.get(bId) || 0;

        // Sort by timestamp (descending)
        return bTimestamp - aTimestamp;
      });
    }

    return data;
  }, [
    selectedMetric,
    allotedPaperTab,
    searchQuery,
    newAllotedPapers,
    activeAllotedPapers,
    reviewPapers,
    milestones,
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

  // Type guards for different data types
  const isResearchPaper = (
    item: ResearchPaper | Milestone | PendingMessage
  ): item is ResearchPaper => {
    return "status" in item;
  };

  const isMilestone = (
    item: ResearchPaper | Milestone | PendingMessage
  ): item is Milestone => {
    return "dueDate" in item && "description" in item;
  };

  const isPendingMessage = (
    item: ResearchPaper | Milestone | PendingMessage
  ): item is PendingMessage => {
    return "message" in item;
  };

  // Action handlers with update tracking
  const handleChat = () => {
    router.push(`/researcher/communication`);
  };

  const handleViewProjectDetails = (projectId: string) => {
    router.push(`/researcher/projects/${projectId}`);
  };

  const handleSendToPeerReview = (paperId: number) => {
    markItemAsUpdated(paperId);
    setCurrentProjectId(paperId.toString());
    setPeerReviewModalOpen(true);
  };

  const handleAddMilestone = (paperId: number) => {
    markItemAsUpdated(paperId);
    setCurrentProjectId(paperId.toString());
    setMilestoneModalOpen(true);
  };

  const handleReply = (messageId: number) => {
    markItemAsUpdated(messageId);
    router.push(`/researcher/communication`);
  };

  const handleMarkAsDone = async (milestoneId: number) => {
    try {
      await markMilestoneDone({
        researcherId: researcherId,
        milestoneId: milestoneId.toString(),
      }).unwrap();

      markItemAsUpdated(milestoneId);
      toast.success("Milestone marked as done successfully");
      await refetchAllData();
      setCurrentPage(1);
    } catch (error) {
      console.error("Error marking milestone as done:", error);
      toast.error("Failed to mark milestone as done. Please try again.");
    }
  };

  const handleAddNote = (paperId: number) => {
    setSelectedProjectId(paperId.toString());
    setIsAddNoteModalOpen(true);
  };

  const handleNoteAdded = () => {
    markItemAsUpdated(Number.parseInt(selectedProjectId));
    refetchAllData();
  };

  const handleSendToBiostatician = async (paperId: number) => {
    try {
      await transferToBiostat({
        researcherId: researcherId,
        projectId: paperId.toString(),
      }).unwrap();

      markItemAsUpdated(paperId);
      toast.success("Paper sent to biostatistician successfully");
      await refetchAllData();
      setCurrentPage(1);
    } catch (error) {
      console.error("Error sending paper to biostatistician:", error);
      toast.error("Failed to send paper to biostatistician. Please try again.");
    }
  };

  const handleSendToTechnicalPerson = async (paperId: number) => {
    try {
      await transferToTechnical({
        researcherId: researcherId,
        projectId: paperId.toString(),
      }).unwrap();

      markItemAsUpdated(paperId);
      toast.success("Paper sent to technical person successfully");
      await refetchAllData();
      setCurrentPage(1);
    } catch (error) {
      console.error("Error sending paper to technical person:", error);
      toast.error(
        "Failed to send paper to technical person. Please try again."
      );
    }
  };

  return (
    <div className="space-y-4">
      {selectedMetric === "Alloted Papers" && (
        <Tabs
          defaultValue="new"
          value={allotedPaperTab}
          onValueChange={(value) =>
            setAllotedPaperTab(value as "new" | "active")
          }
          className="w-full"
        >
          <TabsList className="grid w-[400px] grid-cols-2">
            <TabsTrigger value="new">New Alloted Papers</TabsTrigger>
            <TabsTrigger value="active">Active Alloted Papers</TabsTrigger>
          </TabsList>
        </Tabs>
      )}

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
                  key={`${selectedMetric}-${
                    "id" in item ? item.id : index
                  }-${index}`}
                  className={
                    updatedItems.some(
                      (updated) => "id" in item && updated.id === item.id
                    )
                      ? "bg-blue-50"
                      : ""
                  }
                >
                  <TableCell className="pl-4">
                    {(currentPage - 1) * itemsPerPage + index + 1}
                  </TableCell>
                  <TableCell className="font-semibold text-sm">
                    {"name" in item ? item.name : "N/A"}
                  </TableCell>
                  <TableCell className="max-w-xs truncate">
                    {"requirements" in item
                      ? item.requirements || "No requirements"
                      : "N/A"}
                  </TableCell>
                  <TableCell>
                    <span className="rounded-xl bg-[#EA343433] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#EA3434]">
                      {formatDate("edd" in item ? item.edd : null)}
                    </span>
                  </TableCell>

                  {/* Conditional cells based on selected metric */}
                  {selectedMetric === "In Peer Review" && (
                    <TableCell>
                      <span className="rounded-xl bg-[#3B86F233] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#3B86F2]">
                        {formatDate(
                          isResearchPaper(item) ? item.review_submit_date : null
                        )}
                      </span>
                    </TableCell>
                  )}

                  {selectedMetric === "Upcoming Milestone" && (
                    <>
                      <TableCell>
                        {isMilestone(item) ? item.description : "N/A"}
                      </TableCell>
                      <TableCell>
                        <span className="rounded-xl bg-[#3B86F233] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#3B86F2]">
                          {formatDate(isMilestone(item) ? item.dueDate : null)}
                        </span>
                      </TableCell>
                    </>
                  )}

                  {selectedMetric === "Pending Messages" && (
                    <TableCell className="max-w-xs truncate">
                      {isPendingMessage(item) ? item.message : "No message"}
                    </TableCell>
                  )}

                  {/* Action column */}
                  <TableCell>
                    {selectedMetric === "Pending Messages" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-blue-500 hover:text-blue-700"
                        onClick={() => handleReply("id" in item ? item.id : 0)}
                      >
                        Reply
                      </Button>
                    ) : selectedMetric === "Upcoming Milestone" ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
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
                            onClick={() =>
                              handleMarkAsDone("id" in item ? item.id : 0)
                            }
                            disabled={isMarkingDone}
                          >
                            {isMarkingDone ? "Marking Done..." : "Done"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : selectedMetric === "In Peer Review" ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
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
                    ) : selectedMetric === "Alloted Papers" ? (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          {/* Different options based on allotedPaperTab */}
                          {allotedPaperTab === "new" ? (
                            <>
                              <DropdownMenuItem
                                className="cursor-pointer hover:bg-[#F4F3FF]"
                                onClick={() => handleChat()}
                              >
                                Chat
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer hover:bg-[#F4F3FF]"
                                onClick={() =>
                                  handleSendToPeerReview(
                                    "id" in item ? item.id : 0
                                  )
                                }
                              >
                                Send to Peer Review
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer hover:bg-[#F4F3FF]"
                                onClick={() =>
                                  handleAddMilestone("id" in item ? item.id : 0)
                                }
                              >
                                Add Milestones
                              </DropdownMenuItem>
                            </>
                          ) : (
                            <>
                              <DropdownMenuItem
                                className="cursor-pointer hover:bg-[#F4F3FF]"
                                onClick={() => handleChat()}
                              >
                                Chat
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer hover:bg-[#F4F3FF]"
                                onClick={() =>
                                  handleSendToPeerReview(
                                    "id" in item ? item.id : 0
                                  )
                                }
                              >
                                Send to Peer review
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer hover:bg-[#F4F3FF]"
                                onClick={() =>
                                  handleAddMilestone("id" in item ? item.id : 0)
                                }
                              >
                                Add Milestones
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer hover:bg-[#F4F3FF]"
                                onClick={() =>
                                  handleSendToBiostatician(
                                    "id" in item ? item.id : 0
                                  )
                                }
                                disabled={isTransferringToBiostat}
                              >
                                {isTransferringToBiostat
                                  ? "Sending to Biostatistician..."
                                  : "Send to Biostatistician"}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="cursor-pointer hover:bg-[#F4F3FF]"
                                onClick={() =>
                                  handleSendToTechnicalPerson(
                                    "id" in item ? item.id : 0
                                  )
                                }
                                disabled={isTransferringToTechnical}
                              >
                                {isTransferringToTechnical
                                  ? "Sending to Technical Person..."
                                  : "Send to Technical Person"}
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ) : null}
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
        researcherId={researcherId}
        projectId={currentProjectId}
        onSuccess={refetchAllData}
      />

      <PeerReviewModal
        open={peerReviewModalOpen}
        onOpenChange={setPeerReviewModalOpen}
        researcherId={researcherId}
        projectId={currentProjectId}
        onSuccess={refetchAllData}
      />
      {/* Add Note Modal */}
      <AddNoteModal
        isOpen={isAddNoteModalOpen}
        onClose={() => setIsAddNoteModalOpen(false)}
        projectId={selectedProjectId}
        researcherId={researcherId}
        onSuccess={handleNoteAdded}
      />
    </div>
  );
}
