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
  useGetInProgressPeerReviewsQuery,
  useGetAcceptedPeerReviewsQuery,
  useGetReviewedPeerReviewsQuery,
  type PeerReviewResponse,
  type ReviewedResponse,
} from "@/src/store/researcher/researcherApiSlice";
import { AddNoteModal } from "../../components/researcher/add-note-model";
import { ReviewModal } from "../../components/researcher/review-model";

type MetricKeys = "In Peer Review" | "Reviewed" | "Accepted Draft";

interface PeerReviewTableProps {
  selectedMetric: MetricKeys;
  researcherId: string;
  searchQuery: string;
  onStatsUpdated?: () => void;
}

interface UpdatedItem {
  id: number;
  timestamp: number;
}

export function PeerReviewTable({
  selectedMetric,
  researcherId,
  searchQuery,
  onStatsUpdated,
}: PeerReviewTableProps) {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [updatedItems, setUpdatedItems] = useState<UpdatedItem[]>([]);
  const [isAddNoteModalOpen, setIsAddNoteModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false); 
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const itemsPerPage = 5;

  // Reset pagination when metric changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedMetric]);

  // API queries for different metrics
  const {
    data: inProgressReviews = [],
    isLoading: isInProgressLoading,
    error: inProgressError,
    refetch: refetchInProgress,
  } = useGetInProgressPeerReviewsQuery(researcherId, {
    skip: selectedMetric !== "In Peer Review",
  });

  const {
    data: acceptedReviews = [],
    isLoading: isAcceptedLoading,
    error: acceptedError,
    refetch: refetchAccepted,
  } = useGetAcceptedPeerReviewsQuery(researcherId, {
    skip: selectedMetric !== "Accepted Draft",
  });

  const {
    data: reviewedReviews = [],
    isLoading: isReviewedLoading,
    error: reviewedError,
    refetch: refetchReviewed,
  } = useGetReviewedPeerReviewsQuery(researcherId, {
    skip: selectedMetric !== "Reviewed",
  });

  // Handle API errors
  useEffect(() => {
    if (inProgressError && selectedMetric === "In Peer Review") {
      toast.error("Failed to fetch in-progress peer reviews");
    }
    if (acceptedError && selectedMetric === "Accepted Draft") {
      toast.error("Failed to fetch accepted peer reviews");
    }
    if (reviewedError && selectedMetric === "Reviewed") {
      toast.error("Failed to fetch reviewed peer reviews");
    }
  }, [inProgressError, acceptedError, reviewedError, selectedMetric]);

  // Function to mark an item as updated
  const markItemAsUpdated = useCallback((id: number) => {
    setUpdatedItems((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      return [...filtered, { id, timestamp: Date.now() }];
    });
  }, []);

  // Function to refetch all data
  const refetchAllData = useCallback(async (): Promise<void> => {
    try {
      const refetchPromises = [];

      if (selectedMetric === "In Peer Review") {
        refetchPromises.push(refetchInProgress());
      }
      if (selectedMetric === "Accepted Draft") {
        refetchPromises.push(refetchAccepted());
      }
      if (selectedMetric === "Reviewed") {
        refetchPromises.push(refetchReviewed());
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
    refetchInProgress,
    refetchAccepted,
    refetchReviewed,
    onStatsUpdated,
  ]);

  // Determine loading state
  const isLoading = useMemo(() => {
    if (selectedMetric === "In Peer Review") return isInProgressLoading;
    if (selectedMetric === "Accepted Draft") return isAcceptedLoading;
    if (selectedMetric === "Reviewed") return isReviewedLoading;
    return false;
  }, [
    selectedMetric,
    isInProgressLoading,
    isAcceptedLoading,
    isReviewedLoading,
  ]);

  // Get filtered data based on selected metric and search query
  const filteredData = useMemo(() => {
    let data: (PeerReviewResponse | ReviewedResponse)[] = [];

    if (selectedMetric === "In Peer Review") {
      data = inProgressReviews;
    } else if (selectedMetric === "Accepted Draft") {
      data = acceptedReviews;
    } else if (selectedMetric === "Reviewed") {
      data = reviewedReviews;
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
    inProgressReviews,
    acceptedReviews,
    reviewedReviews,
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

  const handleAddNote = (paperId: number) => {
    setSelectedProjectId(paperId.toString());
    setIsAddNoteModalOpen(true);
  };

  const handleNoteAdded = () => {
    markItemAsUpdated(Number.parseInt(selectedProjectId));
    refetchAllData();
  };

  const handleViewProjectDetails = (projectId: string) => {
    router.push(`/researcher/peer-review/${projectId}`);
  };

  const handleSendForReview = (paperId: number) => {
    setSelectedProjectId(paperId.toString()); // Set the project ID for the modal
    setIsReviewModalOpen(true); // Open the ReviewModal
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
              <TableHead>Sr. No.</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Requirement</TableHead>
              <TableHead>EDD</TableHead>
              <TableHead>Submitted for Review</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="bg-white">
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-4">
                  Loading data...
                </TableCell>
              </TableRow>
            ) : paginatedData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-4">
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
                    {item.name || "N/A"}
                  </TableCell>
                  <TableCell className="max-w-xs truncate">
                    {item.requirements || "No requirements"}
                  </TableCell>
                  <TableCell>
                    <span className="rounded-xl bg-[#EA343433] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#EA3434]">
                      {formatDate(item.edd)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="rounded-xl bg-[#3B86F233] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#3B86F2]">
                      {formatDate(
                        "review_submit_date" in item
                          ? item.review_submit_date
                          : null
                      )}
                    </span>
                  </TableCell>
                  <TableCell>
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
                        {selectedMetric === "In Peer Review" && (
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() => handleAddNote(item.id)}
                          >
                            Add Note
                          </DropdownMenuItem>
                        )}
                        {selectedMetric === "Reviewed" && (
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() => handleSendForReview(item.id)}
                          >
                            Send for Review
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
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

      {/* Add Note Modal */}
      <AddNoteModal
        isOpen={isAddNoteModalOpen}
        onClose={() => setIsAddNoteModalOpen(false)}
        projectId={selectedProjectId}
        researcherId={researcherId}
        onSuccess={handleNoteAdded}
      />

      {/* Review Modal */}
      <ReviewModal
        open={isReviewModalOpen}
        onOpenChange={setIsReviewModalOpen}
        researcherId={researcherId}
        projectId={selectedProjectId}
        onSuccess={() => {
          markItemAsUpdated(Number.parseInt(selectedProjectId));
          refetchAllData();
          setCurrentPage(1); // Reset to first page after success
        }}
      />
    </div>
  );
}
