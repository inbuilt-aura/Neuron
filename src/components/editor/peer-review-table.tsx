"use client";

import type React from "react";

import { useState, useMemo, useEffect, useRef } from "react";
import { MoreVertical, FileText, X } from "lucide-react";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "react-hot-toast";
import { format, parseISO } from "date-fns";
import {
  useGetPeerReviewsForReviewQuery,
  useGetPeerReviewsSentBackQuery,
  useSendPeerReviewToAdminMutation,
  useRejectPeerReviewMutation,
  useAcceptPeerReviewQuery,
  type PeerReview,
} from "@/src/store/editor/editorApiSlice";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

import { useRouter } from "next/navigation";

interface PeerReviewTableProps {
  editorId: string;
  searchQuery: string;
}

type ModalType = "correction" | "description" | null;

export function PeerReviewTable({
  editorId,
  searchQuery,
}: PeerReviewTableProps) {
  const [activeTab, setActiveTab] = useState<"review" | "admin">("review");
  const [currentPage, setCurrentPage] = useState(1);
  const [showActionMenu, setShowActionMenu] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<ModalType>(null);
  const [selectedReview, setSelectedReview] = useState<PeerReview | null>(null);
  const [description, setDescription] = useState("");
  const [updatedItems, setUpdatedItems] = useState<number[]>([]);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [suggestionModalOpen, setSuggestionModalOpen] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState<string>("");
  const [acceptReviewParams, setAcceptReviewParams] = useState<{
    userId: string;
    projectId: string;
  } | null>(null);

  // Reference to detect clicks outside the action menu
  const actionMenuRef = useRef<HTMLDivElement>(null);
  const actionButtonRefs = useRef<{ [key: number]: HTMLButtonElement | null }>(
    {}
  );

  const itemsPerPage = 5;

  // In the PeerReviewTable component, add the router
  const router = useRouter();

  // Use the normal query hook
  const {
    data: acceptResult,
    isLoading: isAccepting,
    error: acceptError,
  } = useAcceptPeerReviewQuery(acceptReviewParams!, {
    skip: !acceptReviewParams,
  });

  // Close action menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        actionMenuRef.current &&
        !actionMenuRef.current.contains(event.target as Node)
      ) {
        setShowActionMenu(null);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Reset page when tab changes
  useEffect(() => {
    setCurrentPage(1);
    setShowActionMenu(null);
  }, [activeTab]);

  // Fetch peer reviews based on active tab
  const {
    data: reviewPeerReviews = [],
    isLoading: isReviewLoading,
    refetch: refetchReviews,
  } = useGetPeerReviewsForReviewQuery(editorId, {
    skip: activeTab !== "review",
  });

  const {
    data: adminPeerReviews = [],
    isLoading: isAdminLoading,
    refetch: refetchAdmin,
  } = useGetPeerReviewsSentBackQuery(editorId, {
    skip: activeTab !== "admin",
  });

  // Mutations for actions
  const [sendToAdmin, { isLoading: isSendingToAdmin }] =
    useSendPeerReviewToAdminMutation();
  const [rejectReview, { isLoading: isRejecting }] =
    useRejectPeerReviewMutation();

  // const [triggerAcceptReview, { isLoading: isAccepting }] = useLazyQuery(
  //   editorApiSlice.endpoints.acceptPeerReview.initiate,
  // )

  // Get the active data based on the current tab and sort by updated items
  const activeData = useMemo(() => {
    const data = [
      ...(activeTab === "review" ? reviewPeerReviews : adminPeerReviews),
    ];

    // Sort data to move updated items to the top
    if (updatedItems.length > 0) {
      data.sort((a, b) => {
        const aIndex = updatedItems.indexOf(a.id);
        const bIndex = updatedItems.indexOf(b.id);

        if (aIndex !== -1 && bIndex !== -1) {
          // Both items are updated, sort by their position in updatedItems (most recent first)
          return aIndex - bIndex;
        } else if (aIndex !== -1) {
          // Only a is updated, it comes first
          return -1;
        } else if (bIndex !== -1) {
          // Only b is updated, it comes first
          return 1;
        }
        // Neither item is updated, maintain original order
        return 0;
      });
    }

    return data;
  }, [activeTab, reviewPeerReviews, adminPeerReviews, updatedItems]);

  // Filter data based on search query
  const filteredData = useMemo(() => {
    if (!searchQuery) return activeData;

    return activeData.filter((review) => {
      const name = review.name?.toLowerCase() || "";
      const requirements = review.requirements?.toLowerCase() || "";
      const query = searchQuery.toLowerCase();
      return name.includes(query) || requirements.includes(query);
    });
  }, [activeData, searchQuery]);

  // Paginate data
  const paginatedData = useMemo(() => {
    return filteredData.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredData, currentPage, itemsPerPage]);

  // Format date helper
  const formatDate = (dateString: string | undefined): string => {
    if (!dateString) return "N/A";
    try {
      return format(parseISO(dateString), "dd/MM/yyyy");
    } catch {
      // If the date is already in the correct format or can't be parsed
      try {
        // Try to parse as a regular date
        return format(new Date(dateString), "dd/MM/yyyy");
      } catch {
        return dateString; // Return as is if all parsing fails
      }
    }
  };

  // Handle tab change
  const handleTabChange = (value: string) => {
    setActiveTab(value as "review" | "admin");
  };

  // Action handlers
  const handleViewDocument = (review: PeerReview) => {
    const url = review.document?.common_file?.url;
    if (url) {
      window.open(url, "_blank");
    } else {
      toast.error("File URL not available");
    }
  };

  const handleAccept = async (review: PeerReview) => {
    setAcceptReviewParams({
      userId: editorId,
      projectId: review.id.toString(),
    });
  };

  useEffect(() => {
    if (acceptResult && acceptReviewParams) {
      // Add the item to the updatedItems array at the beginning (most recent)
      setUpdatedItems((prev) => [
        Number.parseInt(acceptReviewParams.projectId),
        ...prev.filter(
          (id) => id !== Number.parseInt(acceptReviewParams.projectId)
        ),
      ]);

      // Reset to first page to see the updated item at the top
      setCurrentPage(1);

      toast.success("Review accepted successfully");

      // Refetch the data
      if (activeTab === "review") {
        refetchReviews();
      } else {
        refetchAdmin();
      }

      // Reset the params
      setAcceptReviewParams(null);
      setShowActionMenu(null);
    }
  }, [
    acceptResult,
    acceptReviewParams,
    activeTab,
    refetchReviews,
    refetchAdmin,
  ]);

  useEffect(() => {
    if (acceptError && acceptReviewParams) {
      toast.error("Failed to accept review. Please try again.");
      console.error(acceptError);
      setAcceptReviewParams(null);
      setShowActionMenu(null);
    }
  }, [acceptError, acceptReviewParams]);

  const handleCorrectionRequired = (review: PeerReview) => {
    setSelectedReview(review);
    setModalType("correction");
    setDescription("");
    setModalOpen(true);
    setShowActionMenu(null);
  };

  const handleSendToAdmin = (review: PeerReview) => {
    setSelectedReview(review);
    setModalType("description");
    setDescription("");
    setModalOpen(true);
    setShowActionMenu(null);
  };

  const handleModalSubmit = async () => {
    if (!selectedReview || !description.trim()) return;

    try {
      if (modalType === "description") {
        await sendToAdmin({
          userId: editorId,
          projectId: selectedReview.id.toString(),
          data: { note: description },
        }).unwrap();

        // Add the item to the updatedItems array at the beginning (most recent)
        setUpdatedItems((prev) => [
          selectedReview.id,
          ...prev.filter((id) => id !== selectedReview.id),
        ]);

        // Reset to first page to see the updated item at the top
        setCurrentPage(1);

        toast.success("Sent to admin successfully");
        if (activeTab === "review") {
          refetchReviews();
        } else {
          refetchAdmin();
        }
      } else if (modalType === "correction") {
        await rejectReview({
          userId: editorId,
          projectId: selectedReview.id.toString(),
          data: { note: description },
        }).unwrap();

        // Add the item to the updatedItems array at the beginning (most recent)
        setUpdatedItems((prev) => [
          selectedReview.id,
          ...prev.filter((id) => id !== selectedReview.id),
        ]);

        // Reset to first page to see the updated item at the top
        setCurrentPage(1);

        toast.success("Correction required sent successfully");
        if (activeTab === "review") {
          refetchReviews();
        } else {
          refetchAdmin();
        }
      }
    } catch (err) {
      toast.error("Operation failed. Please try again.");
      console.error(err);
    } finally {
      setModalOpen(false);
      setSelectedReview(null);
      setDescription("");
    }
  };

  // Update the handleViewProjectDetails function to navigate to the project details page
  const handleViewProjectDetails = (reviewId: number) => {
    router.push(`/editor/projects/${reviewId}`);
    setShowActionMenu(null);
  };

  const handleViewSuggestion = (review: PeerReview) => {
    setSelectedSuggestion(review.comments || "No suggestion available");
    setSuggestionModalOpen(true);
    setShowActionMenu(null);
  };

  const toggleActionMenu = (reviewId: number, event: React.MouseEvent) => {
    // If already showing this menu, close it
    if (showActionMenu === reviewId) {
      setShowActionMenu(null);
      return;
    }

    // Calculate position to ensure menu is fully visible
    const button = event.currentTarget as HTMLElement;
    const rect = button.getBoundingClientRect();
    const windowWidth = window.innerWidth;

    // Position the menu to the left of the button if it would overflow the right edge
    const menuWidth = 180; // Approximate width of the menu
    const left =
      rect.right + menuWidth > windowWidth
        ? rect.left - menuWidth
        : rect.left - 130; // Position to the left of the button

    setMenuPosition({
      top: rect.bottom + window.scrollY,
      left: left + window.scrollX,
    });

    setShowActionMenu(reviewId);
  };

  const isLoading = activeTab === "review" ? isReviewLoading : isAdminLoading;

  return (
    <>
      <div className="space-y-4">
        <Tabs
          defaultValue="review"
          value={activeTab}
          onValueChange={handleTabChange}
        >
          <TabsList className="grid w-[400px] grid-cols-2">
            <TabsTrigger value="review">For Review</TabsTrigger>
            <TabsTrigger value="admin">Suggestion From Admin</TabsTrigger>
          </TabsList>
        </Tabs>

        <Card>
          <Table>
            <TableHeader className="bg-[#F9F9FD]">
              <TableRow>
                <TableHead>Sr. No.</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Requirement</TableHead>
                <TableHead>EDD</TableHead>
                <TableHead>File</TableHead>
                <TableHead>
                  {activeTab === "review"
                    ? "Any Additional Data"
                    : "Suggestions"}
                </TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="bg-white">
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-4">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-4">
                    No peer reviews found
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map((review, index) => (
                  <TableRow
                    key={review.id}
                    className={`relative ${
                      updatedItems.includes(review.id) ? "bg-blue-50" : ""
                    }`}
                  >
                    <TableCell>
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </TableCell>
                    <TableCell className="font-semibold text-sm">
                      {review.name || "Project Name"}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {review.requirements || "No requirements"}
                    </TableCell>
                    <TableCell>
                      <span className="rounded-xl bg-[#EA343433] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#EA3434]">
                        {formatDate(review.edd)}
                      </span>
                    </TableCell>
                    <TableCell>
                      {review.document?.common_file ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="flex items-center gap-1 text-blue-600"
                          onClick={() => handleViewDocument(review)}
                        >
                          <FileText className="h-4 w-4" />
                          <span className="underline">
                            {review.document.common_file.name ||
                              "File Name.pdf"}
                          </span>
                        </Button>
                      ) : (
                        <span className="text-sm text-gray-500">
                          No document
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">
                      {review.comments || "No comments"}
                    </TableCell>
                    <TableCell className="relative">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => toggleActionMenu(review.id, e)}
                        ref={(el) => {
                          if (el) {
                            actionButtonRefs.current[review.id] = el;
                          }
                        }}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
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
                    Math.min(
                      Math.ceil(filteredData.length / itemsPerPage),
                      p + 1
                    )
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
      </div>

      {/* Floating Action Menu */}
      {showActionMenu !== null && (
        <div
          ref={actionMenuRef}
          className="fixed z-50 bg-white border rounded-md shadow-lg py-1 w-48"
          style={{
            top: `${menuPosition.top}px`,
            left: `${menuPosition.left}px`,
          }}
        >
          {activeTab === "review" ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-sm px-4 py-2 hover:bg-gray-100"
                onClick={() => {
                  const review = paginatedData.find(
                    (r) => r.id === showActionMenu
                  );
                  if (review) handleAccept(review);
                }}
                disabled={isAccepting}
              >
                {isAccepting ? "Accepting..." : "Accept"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-sm px-4 py-2 hover:bg-gray-100"
                onClick={() => {
                  const review = paginatedData.find(
                    (r) => r.id === showActionMenu
                  );
                  if (review) handleCorrectionRequired(review);
                }}
              >
                Correction Required
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-sm px-4 py-2 hover:bg-gray-100"
                onClick={() => {
                  const review = paginatedData.find(
                    (r) => r.id === showActionMenu
                  );
                  if (review) handleSendToAdmin(review);
                }}
              >
                Send to Admin
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-sm px-4 py-2 hover:bg-gray-100"
                onClick={() => {
                  const review = paginatedData.find(
                    (r) => r.id === showActionMenu
                  );
                  if (review) handleViewProjectDetails(review.id);
                }}
              >
                View Project Details
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-sm px-4 py-2 hover:bg-gray-100"
                onClick={() => {
                  const review = paginatedData.find(
                    (r) => r.id === showActionMenu
                  );
                  if (review) handleViewSuggestion(review);
                }}
              >
                View Suggestion
              </Button>
            </>
          )}
        </div>
      )}

      {/* Modal for Correction Required and Send to Admin */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <div className="absolute right-4 top-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setModalOpen(false)}
              className="h-6 w-6 rounded-full"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <DialogHeader>
            <DialogTitle>
              {modalType === "correction"
                ? "Add Required Correction"
                : "Add Description"}
            </DialogTitle>
            {modalType === "correction" && selectedReview && (
              <p className="text-sm text-gray-500 mt-1">
                {selectedReview.requirements ||
                  "Lorem ipsum dolor sit amet, consectetur adipiscing elit."}
              </p>
            )}
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-medium">
                {modalType === "correction" ? "Add Correction" : "Add"}{" "}
                <span className="text-red-500">*</span>
              </label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter a description..."
                className="min-h-[120px]"
              />
            </div>
          </div>
          <div className="flex justify-between mt-4">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleModalSubmit}
              disabled={!description.trim() || isSendingToAdmin || isRejecting}
              className="bg-[#0B4776] hover:bg-[#0B4776]/90 text-white"
            >
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Suggestion Modal */}
      <Dialog open={suggestionModalOpen} onOpenChange={setSuggestionModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <div className="absolute right-4 top-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSuggestionModalOpen(false)}
              className="h-6 w-6 rounded-full"
            >
            
            </Button>
          </div>
          <DialogHeader>
            <DialogTitle>Suggestion</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-4 text-sm text-gray-700 leading-relaxed">
              {selectedSuggestion.split("\n").map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
