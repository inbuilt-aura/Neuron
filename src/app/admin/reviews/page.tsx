"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { MoreVertical, X } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "react-hot-toast";
import { format } from "date-fns";
import Header from "@/src/components/sale/header";
import { useGetUserProfileQuery } from "@/src/store/apiSlice";
import {
  useGetPapersQuery,
  useAddSuggestionMutation,
  type PaperProject,
} from "@/src/store/admin/adminApiSlice";

// Keep track of recently updated items
interface UpdatedItem {
  id: number;
  timestamp: number;
}

export default function AdminPapersPage() {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [updatedItems, setUpdatedItems] = useState<UpdatedItem[]>([]);
  const [descriptionModalOpen, setDescriptionModalOpen] = useState(false);
  const [suggestionModalOpen, setSuggestionModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<PaperProject | null>(
    null
  );
  const [suggestion, setSuggestion] = useState("");
  const itemsPerPage = 10;

  // Get user profile for header
  const { data: userProfile, isLoading: profileLoading } =
    useGetUserProfileQuery();
  const userName = userProfile?.firstName || "";

  // API queries
  const {
    data: papers = [],
    isLoading: isPapersLoading,
    error: papersError,
    refetch: refetchPapers,
  } = useGetPapersQuery();

  // Mutations
  const [addSuggestion, { isLoading: isAddingSuggestion }] =
    useAddSuggestionMutation();

  // Function to mark an item as updated
  const markItemAsUpdated = useCallback((id: number) => {
    setUpdatedItems((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      return [{ id, timestamp: Date.now() }, ...filtered];
    });
  }, []);

  // Handle API errors
  if (papersError) {
    toast.error("Failed to fetch papers");
  }

  // Sort data to move recently updated items to the top
  const sortedPapers = [...papers].sort((a, b) => {
    const aTimestamp =
      updatedItems.find((item) => item.id === a.id)?.timestamp || 0;
    const bTimestamp =
      updatedItems.find((item) => item.id === b.id)?.timestamp || 0;
    return bTimestamp - aTimestamp;
  });

  // Paginate the data
  const paginatedData = sortedPapers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Format date helper
  const formatDate = (dateString: string): string => {
    try {
      return format(new Date(dateString), "dd/MM/yyyy");
    } catch {
      return "Invalid Date";
    }
  };

  // Action handlers
  const handleViewProjectDetails = (projectId: number) => {
    markItemAsUpdated(projectId);
    router.push(`/admin/projects/${projectId}`);
  };

  const handleViewDescription = (project: PaperProject) => {
    setSelectedProject(project);
    setDescriptionModalOpen(true);
  };

  const handleAddSuggestion = (project: PaperProject) => {
    setSelectedProject(project);
    setSuggestion("");
    setSuggestionModalOpen(true);
  };

  const handleSubmitSuggestion = async () => {
    if (!selectedProject || !suggestion.trim()) {
      toast.error("Please enter a suggestion");
      return;
    }

    try {
      const response = await addSuggestion({
        projectId: selectedProject.id,
        suggestion: suggestion.trim(),
      }).unwrap();

      // Check if response has the expected structure
      if (response && typeof response === "object" && "id" in response) {
        toast.success("Suggestion added successfully");
        markItemAsUpdated(selectedProject.id);
        setSuggestionModalOpen(false);
        setSuggestion("");
        setSelectedProject(null);
        refetchPapers();
      } else {
        toast.error("Unexpected response format. Please try again.");
      }
    } catch (err) {
      console.error("Add suggestion error:", err);
      toast.error("Failed to add suggestion");
    }
  };

  const handleRefreshData = async () => {
    try {
      await refetchPapers();
      toast.success("Data refreshed successfully");
    } catch (err) {
      console.error("Refresh error:", err);
      toast.error("Failed to refresh data");
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Header */}
      <div className="md:block hidden">
        <Header
          title={
            profileLoading
              ? "Welcome Back 👋"
              : `Welcome Back, ${userName.toUpperCase()} 👋`
          }
          subtitle="Here's what's happening with your team,"

        />
      </div>

      {/* Mobile view */}
      <div className="md:hidden p-4 pt-[100px]">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">Review Section</h2>
            <div className="bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">
              S
            </div>
          </div>
        </div>
      </div>

      {/* Review Section Content */}
      <div className="px-4 mb-6">
        <div className="flex justify-end mb-4">
          <Button variant="outline" onClick={handleRefreshData}>
            Refresh Data
          </Button>
        </div>

        <Card>
          <Table>
            <TableHeader className="bg-gray-50">
              <TableRow>
                <TableHead>Sr. No.</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Requirement</TableHead>
                <TableHead>EDD</TableHead>
                <TableHead>File</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="bg-white">
              {isPapersLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-4">
                    Loading papers...
                  </TableCell>
                </TableRow>
              ) : paginatedData.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-4">
                    No papers found
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map((paper, index) => (
                  <TableRow
                    key={`${paper.id}-${index}`}
                    className={
                      updatedItems.some((updated) => updated.id === paper.id)
                        ? "bg-blue-50"
                        : ""
                    }
                  >
                    <TableCell className="pl-4">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </TableCell>
                    <TableCell className="font-semibold text-sm">
                      {paper.name}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {paper.requirements}
                    </TableCell>
                    <TableCell>
                      <span className="rounded-xl bg-[#EA343433] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#EA3434]">
                        {formatDate(paper.edd)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <a
                        href={paper.document.common_file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:text-blue-800 underline"
                      >
                        {paper.document.common_file.name}
                      </a>
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {paper.requirements}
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
                            onClick={() => handleAddSuggestion(paper)}
                          >
                            Add Suggestion
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() => handleViewProjectDetails(paper.id)}
                          >
                            View Project Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() => handleViewDescription(paper)}
                          >
                            View Description
                          </DropdownMenuItem>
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
        {sortedPapers.length > 0 && (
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
                {Math.ceil(sortedPapers.length / itemsPerPage)}
              </div>
              <Button
                variant="outline"
                className="text-sm font-medium border-[1px] border-[#E0E0E0]"
                onClick={() =>
                  setCurrentPage((p) =>
                    Math.min(
                      Math.ceil(sortedPapers.length / itemsPerPage),
                      p + 1
                    )
                  )
                }
                disabled={
                  currentPage === Math.ceil(sortedPapers.length / itemsPerPage)
                }
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Description Modal */}
      <Dialog
        open={descriptionModalOpen}
        onOpenChange={setDescriptionModalOpen}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle>Description</DialogTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setDescriptionModalOpen(false)}
                className="h-6 w-6 rounded-full"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          <div className="py-4">
            <p className="text-gray-700 leading-relaxed">
              {selectedProject?.requirements}
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Suggestion Modal */}
      <Dialog open={suggestionModalOpen} onOpenChange={setSuggestionModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle>Add Suggestion</DialogTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSuggestionModalOpen(false)}
                className="h-6 w-6 rounded-full"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Project: {selectedProject?.name}
              </label>
              <Textarea
                placeholder="Enter your suggestion..."
                value={suggestion}
                onChange={(e) => setSuggestion(e.target.value)}
                rows={4}
                className="w-full"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setSuggestionModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmitSuggestion}
                disabled={isAddingSuggestion || !suggestion.trim()}
                className="bg-[#0B4776] hover:bg-[#0B4776]/90"
              >
                {isAddingSuggestion ? "Adding..." : "Add Suggestion"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
