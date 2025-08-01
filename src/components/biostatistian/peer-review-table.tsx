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
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import {
  useGetPeerReviewsAcceptedQuery,
  useGetPeerReviewsReviewedQuery,
  useGetPeerReviewsInProgressQuery,
  useTransferPaperToTechnicalMutation,
} from "@/src/store/biostatistician/biostatisticianApiSlice";
import { AddNoteModal } from "./add-note";

// Define proper types for the data
interface Paper {
  id: number;
  name: string;
  requirements: string;
  edd: string;
  status?: string;
  review_submit_date?: string;
  comments?: string | null;
  reviewer?: {
    designation: string;
  };
}

// Keep track of recently updated items
interface UpdatedItem {
  id: number;
  timestamp: number;
}

type MetricKeys = "In Peer Review" | "Reviewed" | "Accepted Draft";

interface PeerReviewTableProps {
  biostatId: string;
  searchQuery: string;
  selectedMetric: MetricKeys;
  onStatsUpdated?: () => void;
}

export function PeerReviewTable({
  biostatId,
  searchQuery,
  selectedMetric,
  onStatsUpdated,
}: PeerReviewTableProps) {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [updatedItems, setUpdatedItems] = useState<UpdatedItem[]>([]);
  const itemsPerPage = 5;
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [isAddNoteModalOpen, setIsAddNoteModalOpen] = useState(false);

  // Add the mutation hook for transferring to technical person
  const [transferToTechnical, { isLoading: isTransferring }] =
    useTransferPaperToTechnicalMutation();

  // Load updated items from localStorage on component mount
  useEffect(() => {
    const savedItems = localStorage.getItem("biostatUpdatedItems");
    if (savedItems) {
      try {
        const parsedItems = JSON.parse(savedItems);
        setUpdatedItems(parsedItems);
      } catch (e) {
        console.error("Failed to parse updated items from localStorage", e);
      }
    }
  }, []);

  // Reset pagination when selected metric changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedMetric]);

  // API queries for different peer review statuses
  const {
    data: inProgressPapers = [],
    isLoading: isInProgressLoading,
    error: inProgressError,
    refetch: refetchInProgress,
  } = useGetPeerReviewsInProgressQuery(biostatId, {
    skip: selectedMetric !== "In Peer Review",
  });

  const {
    data: reviewedPapers = [],
    isLoading: isReviewedLoading,
    error: reviewedError,
    refetch: refetchReviewed,
  } = useGetPeerReviewsReviewedQuery(biostatId, {
    skip: selectedMetric !== "Reviewed",
  });

  const {
    data: acceptedPapers = [],
    isLoading: isAcceptedLoading,
    error: acceptedError,
    refetch: refetchAccepted,
  } = useGetPeerReviewsAcceptedQuery(biostatId, {
    skip: selectedMetric !== "Accepted Draft",
  });

  // Handle API errors
  useEffect(() => {
    if (inProgressError && selectedMetric === "In Peer Review") {
      toast.error("Failed to fetch in-progress peer reviews");
    }
    if (reviewedError && selectedMetric === "Reviewed") {
      toast.error("Failed to fetch reviewed peer reviews");
    }
    if (acceptedError && selectedMetric === "Accepted Draft") {
      toast.error("Failed to fetch accepted peer reviews");
    }
  }, [inProgressError, reviewedError, acceptedError, selectedMetric]);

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
      localStorage.setItem("biostatUpdatedItems", JSON.stringify(updatedItems));
    }
  }, [updatedItems]);

  // Function to refetch all data
  const refetchAllData = useCallback(async (): Promise<void> => {
    try {
      const refetchPromises = [];
      if (selectedMetric === "In Peer Review") {
        refetchPromises.push(refetchInProgress());
      }
      if (selectedMetric === "Reviewed") {
        refetchPromises.push(refetchReviewed());
      }
      if (selectedMetric === "Accepted Draft") {
        refetchPromises.push(refetchAccepted());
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
    refetchReviewed,
    refetchAccepted,
    onStatsUpdated,
  ]);

  // Determine loading state
  const isLoading = useMemo(() => {
    if (selectedMetric === "In Peer Review") {
      return isInProgressLoading;
    }
    if (selectedMetric === "Reviewed") {
      return isReviewedLoading;
    }
    if (selectedMetric === "Accepted Draft") {
      return isAcceptedLoading;
    }
    return false;
  }, [
    selectedMetric,
    isInProgressLoading,
    isReviewedLoading,
    isAcceptedLoading,
  ]);

  // Get table headers based on selected metric
  const getTableHeaders = (): string[] => {
    const baseHeaders = ["Sr. No.", "Name", "Requirement", "EDD"];

    if (selectedMetric === "In Peer Review") {
      return [...baseHeaders, "Submitted for Review", "Action"];
    } else if (selectedMetric === "Reviewed") {
      return [...baseHeaders, "Suggested Changes", "From", "Action"];
    } else if (selectedMetric === "Accepted Draft") {
      return [...baseHeaders, "Action"];
    }

    return [...baseHeaders, "Action"];
  };

  // Get filtered data based on selected metric and search query
  const filteredData = useMemo(() => {
    let data: Paper[] = [];

    if (selectedMetric === "In Peer Review") {
      data = inProgressPapers as Paper[];
    } else if (selectedMetric === "Reviewed") {
      data = reviewedPapers as Paper[];
    } else if (selectedMetric === "Accepted Draft") {
      data = acceptedPapers as Paper[];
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
    inProgressPapers,
    reviewedPapers,
    acceptedPapers,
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
  const handleViewProjectDetails = (paperId: string) => {
    markItemAsUpdated(Number.parseInt(paperId));
    router.push(`/biostatistician/projects/${paperId}`);
  };

  const handleAddNote = (paperId: number) => {
    setSelectedProjectId(paperId.toString());
    setIsAddNoteModalOpen(true);
  };

  const handleNoteAdded = () => {
    markItemAsUpdated(Number.parseInt(selectedProjectId));
    refetchAllData();
  };

  const handleSendToTechnicalPerson = async (paperId: number) => {
    try {
      const response = await transferToTechnical({
        biostatId,
        projectId: paperId.toString(),
      }).unwrap();

      if (response && response.status === "REVIEW") {
        toast.success("Project transferred to technical person successfully");
        markItemAsUpdated(paperId);
        refetchAllData();
      } else {
        toast.error("Failed to transfer project to technical person");
      }
    } catch (error: unknown) {
      console.error("Error transferring to technical person:", error);

      // Type guard for FetchBaseQueryError
      if (error && typeof error === "object" && "data" in error) {
        const fetchError = error as FetchBaseQueryError;
        const errorMessage =
          typeof fetchError.data === "object" &&
          fetchError.data !== null &&
          "message" in fetchError.data
            ? String(fetchError.data.message)
            : "Failed to transfer project to technical person";
        toast.error(errorMessage);
      } else {
        toast.error("Failed to transfer project to technical person");
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button
          variant="outline"
          onClick={refetchAllData}
          disabled={isTransferring}
        >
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
            {isLoading || isTransferring ? (
              <TableRow>
                <TableCell
                  colSpan={getTableHeaders().length}
                  className="text-center py-4"
                >
                  {isTransferring ? "Processing..." : "Loading data..."}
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
                  {selectedMetric === "In Peer Review" && (
                    <TableCell>
                      <span className="rounded-xl bg-[#3B86F233] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#3B86F2]">
                        {formatDate(item.review_submit_date)}
                      </span>
                    </TableCell>
                  )}

                  {/* Suggested Changes column for Reviewed */}
                  {selectedMetric === "Reviewed" && (
                    <TableCell>{item.comments || "No comments"}</TableCell>
                  )}

                  {/* From column for Reviewed */}
                  {selectedMetric === "Reviewed" && (
                    <TableCell>{item.reviewer?.designation || "N/A"}</TableCell>
                  )}

                  {/* Action column */}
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
                            onClick={() => handleSendToTechnicalPerson(item.id)}
                            disabled={isTransferring}
                          >
                            Send to Technical Person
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
              disabled={currentPage === 1 || isTransferring}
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
                currentPage === Math.ceil(filteredData.length / itemsPerPage) ||
                isTransferring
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
        biostatId={biostatId}
        onSuccess={handleNoteAdded}
      />
    </div>
  );
}
