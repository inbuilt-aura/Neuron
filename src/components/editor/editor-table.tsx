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
  useGetNewPapersQuery,
  useGetActivePapersQuery,
  useGetInPeerReviewPapersQuery,
  useGetUpcomingMilestonesQuery,
  useGetPendingMessagesQuery,
  useTransferToTechnicalMutation,
  useTransferToBiostatMutation,
} from "@/src/store/editor/editorApiSlice";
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

type MetricKeys =
  | "Alloted Papers"
  | "In Peer Review"
  | "Upcoming Milestone"
  | "Pending Messages";

interface EditorTableProps {
  selectedMetric: MetricKeys;
  editorId: string;
  searchQuery: string;
  onStatsUpdated?: () => void;
}

// Keep track of recently updated items
interface UpdatedItem {
  id: number;
  timestamp: number;
}

export function EditorTable({
  selectedMetric,
  editorId,
  searchQuery,
  onStatsUpdated,
}: EditorTableProps) {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [allotedPaperTab, setAllotedPaperTab] = useState<"new" | "active">(
    "new"
  );
  const [updatedItems, setUpdatedItems] = useState<UpdatedItem[]>([]);
  const itemsPerPage = 5;
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [isAddNoteModalOpen, setIsAddNoteModalOpen] = useState(false);
  const [currentProjectId, setCurrentProjectId] = useState<string>("");
  const [milestoneModalOpen, setMilestoneModalOpen] = useState(false);

  // Transfer mutations
  const [transferToTechnical, { isLoading: isTransferringToTechnical }] =
    useTransferToTechnicalMutation();
  const [transferToBiostat, { isLoading: isTransferringToBiostat }] =
    useTransferToBiostatMutation();

  // Load updated items from localStorage on component mount
  useEffect(() => {
    // Load updated items from localStorage on component mount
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

  // Reset pagination when metric or tab changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedMetric, allotedPaperTab]);

  // API queries for New and Active Alloted Papers
  const {
    data: newPapers = [],
    isLoading: isNewPapersLoading,
    error: newPapersError,
    refetch: refetchNewPapers,
  } = useGetNewPapersQuery(editorId, {
    skip: !(selectedMetric === "Alloted Papers" && allotedPaperTab === "new"),
  });

  const {
    data: activePapers = [],
    isLoading: isActivePapersLoading,
    error: activePapersError,
    refetch: refetchActivePapers,
  } = useGetActivePapersQuery(editorId, {
    skip: !(
      selectedMetric === "Alloted Papers" && allotedPaperTab === "active"
    ),
  });

  // API query for In Peer Review Papers
  const {
    data: inPeerReviewPapers = [],
    isLoading: isInPeerReviewLoading,
    error: inPeerReviewError,
    refetch: refetchInPeerReview,
  } = useGetInPeerReviewPapersQuery(editorId, {
    skip: selectedMetric !== "In Peer Review",
  });

  // API query for Upcoming Milestones
  const {
    data: upcomingMilestones = [],
    isLoading: isUpcomingMilestonesLoading,
    error: upcomingMilestonesError,
    refetch: refetchUpcomingMilestones,
  } = useGetUpcomingMilestonesQuery(editorId, {
    skip: selectedMetric !== "Upcoming Milestone",
  });

  // API query for Pending Messages
  const {
    data: pendingMessages = [],
    isLoading: isPendingMessagesLoading,
    error: pendingMessagesError,
    refetch: refetchPendingMessages,
  } = useGetPendingMessagesQuery(editorId, {
    skip: selectedMetric !== "Pending Messages",
  });

  // Handle API errors
  useEffect(() => {
    if (
      newPapersError &&
      selectedMetric === "Alloted Papers" &&
      allotedPaperTab === "new"
    ) {
      toast.error("Failed to fetch new papers");
    }
    if (
      activePapersError &&
      selectedMetric === "Alloted Papers" &&
      allotedPaperTab === "active"
    ) {
      toast.error("Failed to fetch active papers");
    }
    if (inPeerReviewError && selectedMetric === "In Peer Review") {
      toast.error("Failed to fetch in peer review papers");
    }
    if (upcomingMilestonesError && selectedMetric === "Upcoming Milestone") {
      toast.error("Failed to fetch upcoming milestones");
    }
    if (pendingMessagesError && selectedMetric === "Pending Messages") {
      toast.error("Failed to fetch pending messages");
    }
  }, [
    newPapersError,
    activePapersError,
    inPeerReviewError,
    upcomingMilestonesError,
    pendingMessagesError,
    selectedMetric,
    allotedPaperTab,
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
      if (selectedMetric === "Alloted Papers" && allotedPaperTab === "new") {
        refetchPromises.push(refetchNewPapers());
      }
      if (selectedMetric === "Alloted Papers" && allotedPaperTab === "active") {
        refetchPromises.push(refetchActivePapers());
      }
      if (selectedMetric === "In Peer Review") {
        refetchPromises.push(refetchInPeerReview());
      }
      if (selectedMetric === "Upcoming Milestone") {
        refetchPromises.push(refetchUpcomingMilestones());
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

      // Don't reset updatedItems here to preserve the sorting order

      toast.success("Data refreshed successfully");
    } catch (error) {
      console.error("Unexpected error during refetch:", error);
      toast.error("Failed to refresh data");
    }
  }, [
    selectedMetric,
    allotedPaperTab,
    refetchNewPapers,
    refetchActivePapers,
    refetchInPeerReview,
    refetchUpcomingMilestones,
    refetchPendingMessages,
    onStatsUpdated,
  ]);

  // Determine loading state
  const isLoading = useMemo(() => {
    if (selectedMetric === "Alloted Papers") {
      return allotedPaperTab === "new"
        ? isNewPapersLoading
        : isActivePapersLoading;
    }
    if (selectedMetric === "In Peer Review") {
      return isInPeerReviewLoading;
    }
    if (selectedMetric === "Upcoming Milestone") {
      return isUpcomingMilestonesLoading;
    }
    if (selectedMetric === "Pending Messages") {
      return isPendingMessagesLoading;
    }
    return false;
  }, [
    selectedMetric,
    allotedPaperTab,
    isNewPapersLoading,
    isActivePapersLoading,
    isInPeerReviewLoading,
    isUpcomingMilestonesLoading,
    isPendingMessagesLoading,
  ]);

  // Get table headers based on selected metric and tab
  const getTableHeaders = (): string[] => {
    if (selectedMetric === "Alloted Papers") {
      if (allotedPaperTab === "new") {
        return ["Sr. No.", "Name", "Requirement", "EDD", "Status", "Action"];
      } else {
        return ["Sr. No.", "Name", "Requirement", "EDD", "Action"];
      }
    }
    if (selectedMetric === "In Peer Review") {
      return [
        "Sr. No.",
        "Name",
        "Requirement",
        "EDD",
        "Submitted for Review",
        "Action",
      ];
    }
    return ["Sr. No.", "Name", "Requirement", "EDD", "Action"];
  };

  // Get filtered data based on selected metric and search query
  const filteredData = useMemo(() => {
    let data: (Paper | UpcomingMilestone | PendingMessage)[] = [];

    if (selectedMetric === "Alloted Papers") {
      data =
        allotedPaperTab === "new"
          ? (newPapers as Paper[])
          : (activePapers as Paper[]);
    } else if (selectedMetric === "In Peer Review") {
      data = inPeerReviewPapers as Paper[];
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
    allotedPaperTab,
    searchQuery,
    newPapers,
    activePapers,
    inPeerReviewPapers,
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
    router.push(`/editor/chat/${paperId}`);
  };

  const handleAddMilestone = (paperId: number) => {
    markItemAsUpdated(paperId);
    setCurrentProjectId(paperId.toString());
    setMilestoneModalOpen(true);
  };

  const handleSendToBiostatistician = async (paperId: number) => {
    try {
      await transferToBiostat({
        editorId: editorId,
        projectId: paperId.toString(),
      }).unwrap();

      markItemAsUpdated(paperId);
      toast.success(`Paper ${paperId} sent to biostatistician successfully`);
      refetchAllData();
    } catch (error) {
      console.error("Failed to transfer to biostatistician:", error);
      toast.error("Failed to send paper to biostatistician. Please try again.");
    }
  };

  const handleSendToTechnicalPerson = async (paperId: number) => {
    try {
      await transferToTechnical({
        editorId: editorId,
        projectId: paperId.toString(),
      }).unwrap();

      markItemAsUpdated(paperId);
      toast.success(`Paper ${paperId} sent to technical person successfully`);
      refetchAllData();
    } catch (error) {
      console.error("Failed to transfer to technical person:", error);
      toast.error(
        "Failed to send paper to technical person. Please try again."
      );
    }
  };

  const handleReply = (paperId: number) => {
    markItemAsUpdated(paperId);
    router.push(`/editor/chat/${paperId}`);
  };

  const handleViewProjectDetails = (paperId: string) => {
    markItemAsUpdated(Number.parseInt(paperId));
    router.push(`/editor/projects/${paperId}`);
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

                  {/* Status column for New Alloted Papers */}
                  {selectedMetric === "Alloted Papers" &&
                    allotedPaperTab === "new" && (
                      <TableCell>
                        <span className="rounded-xl bg-[#EA343433] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#EA3434]">
                          {(item as Paper).status || "New"}
                        </span>
                      </TableCell>
                    )}

                  {/* Submitted for Review column for In Peer Review */}
                  {selectedMetric === "In Peer Review" && (
                    <TableCell>
                      <span className="rounded-xl bg-[#3B86F233] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#3B86F2]">
                        {formatDate(
                          "review_submit_date" in item
                            ? item.review_submit_date
                            : null
                        )}
                      </span>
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
                              handleAddMilestone("id" in item ? item.id : 0)
                            }
                          >
                            Add Milestone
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
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() => handleChat(item.id)}
                          >
                            Chat
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() =>
                              handleAddMilestone("id" in item ? item.id : 0)
                            }
                          >
                            Add Milestone
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() => handleSendToBiostatistician(item.id)}
                            disabled={isTransferringToBiostat}
                          >
                            {isTransferringToBiostat
                              ? "Sending to Biostatistician..."
                              : "Send to Biostatistician"}
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() => handleSendToTechnicalPerson(item.id)}
                            disabled={isTransferringToTechnical}
                          >
                            {isTransferringToTechnical
                              ? "Sending to Technical Person..."
                              : "Send to Technical Person"}
                          </DropdownMenuItem>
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
      <AddMilestoneModal
        open={milestoneModalOpen}
        onOpenChange={setMilestoneModalOpen}
        editorId={editorId}
        projectId={currentProjectId}
        onSuccess={refetchAllData}
      />
      {/* Add Note Modal */}
      <AddNoteModal
        isOpen={isAddNoteModalOpen}
        onClose={() => setIsAddNoteModalOpen(false)}
        projectId={selectedProjectId}
        editorId={editorId}
        onSuccess={handleNoteAdded}
      />
    </div>
  );
}
