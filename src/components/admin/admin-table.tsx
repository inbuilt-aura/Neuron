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
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "react-hot-toast";
import { format } from "date-fns";
import { useGetProjectsQuery } from "@/src/store/admin/adminApiSlice";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AssignProject } from "./assign-project";

// Keep track of recently updated items
interface UpdatedItem {
  id: number;
  timestamp: number;
}

type MetricKeys =
  | "Total Projects"
  | "Fast Track Project"
  | "Completed"
  | "Yet to Assign";
type ProjectType = "FAST_TRACK" | "REGULAR";

interface AdminTableProps {
  searchQuery: string;
  selectedMetric: MetricKeys;
  onStatsUpdated?: () => void;
}

export function AdminTable({
  searchQuery,
  selectedMetric,
  onStatsUpdated,
}: AdminTableProps) {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [updatedItems, setUpdatedItems] = useState<UpdatedItem[]>([]);
  const [projectType, setProjectType] = useState<ProjectType>("FAST_TRACK");
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedProjectForAssignment, setSelectedProjectForAssignment] =
    useState<number | null>(null);
  const itemsPerPage = 5;

  // Reset pagination when selected metric changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedMetric, projectType]);

  // Load updated items from localStorage on component mount
  useEffect(() => {
    const savedItems = localStorage.getItem("adminUpdatedItems");
    if (savedItems) {
      try {
        const parsedItems = JSON.parse(savedItems);
        setUpdatedItems(parsedItems);
      } catch (e) {
        console.error("Failed to parse updated items from localStorage", e);
      }
    }
  }, []);

  // Determine query parameters based on selected metric and project type
  const getQueryParams = () => {
    const params: { status?: string; type?: string } = {};

    switch (selectedMetric) {
      case "Fast Track Project":
        params.type = "FAST_TRACK";
        break;
      case "Completed":
        params.status = "COMPLETED";
        break;
      case "Yet to Assign":
        params.status = "ASSESS";
        params.type = projectType; // Add project type for Yet to Assign
        break;
      case "Total Projects":
      default:
        // No additional params for total projects
        break;
    }

    return Object.keys(params).length > 0 ? params : undefined;
  };

  // API queries
  const {
    data: projects = [],
    isLoading: isProjectsLoading,
    error: projectsError,
    refetch: refetchProjects,
  } = useGetProjectsQuery(getQueryParams());

  // Handle API errors
  useEffect(() => {
    if (projectsError) {
      toast.error("Failed to fetch projects");
    }
  }, [projectsError]);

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
      localStorage.setItem("adminUpdatedItems", JSON.stringify(updatedItems));
    }
  }, [updatedItems]);

  // Function to refetch all data
  const refetchAllData = useCallback(async (): Promise<void> => {
    try {
      await refetchProjects();

      if (onStatsUpdated) {
        await onStatsUpdated();
      }

      toast.success("Data refreshed successfully");
    } catch (error) {
      console.error("Unexpected error during refetch:", error);
      toast.error("Failed to refresh data");
    }
  }, [refetchProjects, onStatsUpdated]);

  // Determine loading state
  const isLoading = isProjectsLoading;

  // Get table headers based on selected metric
  const getTableHeaders = (): string[] => {
    switch (selectedMetric) {
      case "Fast Track Project":
        return [
          "Sr. No.",
          "Project Name",
          "EDD",
          "Client Name",
          "Researcher Allotted",
          "Start Date",
          "Action",
        ];
      case "Completed":
        return [
          "Sr. No.",
          "Name",
          "Requirement",
          "EDD",
          "Project Completion Date",
          "Action",
        ];
      case "Yet to Assign":
        return [
          "Sr. No.",
          "Name",
          "Sales Representative",
          "Requirement",
          "Total Payment",
          "Action",
        ];
      case "Total Projects":
      default:
        return ["Sr. No.", "Name", "Requirement", "EDD", "Status", "Action"];
    }
  };

  // Get filtered data based on search query
  const filteredData = useMemo(() => {
    let data = projects;

    // Apply search filter
    if (searchQuery && data.length > 0) {
      data = data.filter((project) => {
        const name = project.name?.toLowerCase() || "";
        const requirements = project.requirements?.toLowerCase() || "";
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
  }, [projects, searchQuery, updatedItems]);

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

  // Get status badge color
  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case "NEW":
        return "bg-blue-100 text-blue-800";
      case "ASSESS":
        return "bg-yellow-100 text-yellow-800";
      case "APPROVED":
        return "bg-green-100 text-green-800";
      case "IN_PROGRESS":
        return "bg-purple-100 text-purple-800";
      case "REVIEW":
        return "bg-orange-100 text-orange-800";
      case "DELIVERED":
        return "bg-teal-100 text-teal-800";
      case "CLOSED":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Action handlers
  const handleViewProjectDetails = (projectId: number) => {
    markItemAsUpdated(projectId);
    router.push(`/admin/projects/${projectId}`);
  };

  const handleAssignProject = (projectId: number) => {
    setSelectedProjectForAssignment(projectId);
    setAssignDialogOpen(true);
  };

  // Get user initials for avatar fallback
  const getUserInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  return (
    <div className="space-y-4">
      {/* Project Type Toggle for "Yet to Assign" */}
      {selectedMetric === "Yet to Assign" && (
        <Tabs
          defaultValue="FAST_TRACK"
          value={projectType}
          onValueChange={(value) => setProjectType(value as ProjectType)}
          className="w-full"
        >
          <TabsList className="grid w-[400px] grid-cols-2">
            <TabsTrigger value="FAST_TRACK">Fast Track Project</TabsTrigger>
            <TabsTrigger value="REGULAR">Simple Project</TabsTrigger>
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
              paginatedData.map((project, index) => (
                <TableRow
                  key={`${selectedMetric}-${project.id}-${index}`}
                  className={
                    updatedItems.some((updated) => updated.id === project.id)
                      ? "bg-blue-50"
                      : ""
                  }
                >
                  <TableCell className="pl-4">
                    {(currentPage - 1) * itemsPerPage + index + 1}
                  </TableCell>

                  {/* Project Name */}
                  <TableCell className="font-semibold text-sm">
                    {project.name}
                  </TableCell>

                  {/* Conditional columns based on selected metric */}
                  {selectedMetric === "Fast Track Project" && (
                    <>
                      <TableCell>
                        <span className="rounded-xl bg-[#EA343433] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#EA3434]">
                          {formatDate(project.edd)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage
                              src={
                                project.Client.profilePic || "/placeholder.svg"
                              }
                            />
                            <AvatarFallback>
                              {getUserInitials(
                                project.Client.firstName,
                                project.Client.lastName
                              )}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm">
                            {project.Client.firstName} {project.Client.lastName}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage
                              src={
                                project.Researcher.profilePic ||
                                "/placeholder.svg"
                              }
                            />
                            <AvatarFallback>
                              {getUserInitials(
                                project.Researcher.firstName,
                                project.Researcher.lastName
                              )}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm">
                            {project.Researcher.firstName}{" "}
                            {project.Researcher.lastName}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-blue-600 text-sm">
                          {formatDate(project.startDate)}
                        </span>
                      </TableCell>
                    </>
                  )}

                  {selectedMetric === "Completed" && (
                    <>
                      <TableCell className="max-w-xs truncate">
                        {project.requirements || "No requirements"}
                      </TableCell>
                      <TableCell>
                        <span className="rounded-xl bg-[#EA343433] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#EA3434]">
                          {formatDate(project.edd)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-green-600 text-sm">
                          {formatDate(project.completionDate)}
                        </span>
                      </TableCell>
                    </>
                  )}

                  {selectedMetric === "Yet to Assign" && (
                    <>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarImage
                              src={
                                project.Sales.profilePic || "/placeholder.svg"
                              }
                            />
                            <AvatarFallback>
                              {getUserInitials(
                                project.Sales.firstName,
                                project.Sales.lastName
                              )}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm">
                            {project.Sales.firstName} {project.Sales.lastName}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">
                        {project.requirements || "No requirements"}
                      </TableCell>
                      <TableCell className="font-semibold">
                        INR. {project.cost.toLocaleString()}
                      </TableCell>
                    </>
                  )}

                  {selectedMetric === "Total Projects" && (
                    <>
                      <TableCell className="max-w-xs truncate">
                        {project.requirements || "No requirements"}
                      </TableCell>
                      <TableCell>
                        <span className="rounded-xl bg-[#EA343433] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#EA3434]">
                          {formatDate(project.edd)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge
                          className={`${getStatusBadgeColor(
                            project.status
                          )} border-0`}
                        >
                          {project.status.replace("_", " ")}
                        </Badge>
                      </TableCell>
                    </>
                  )}

                  {/* Action column - Fixed the error here */}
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
                          onClick={() => handleViewProjectDetails(project.id)}
                        >
                          View Project Details
                        </DropdownMenuItem>
                        {selectedMetric === "Yet to Assign" && (
                          <DropdownMenuItem
                            className="cursor-pointer hover:bg-[#F4F3FF]"
                            onClick={() => handleAssignProject(project.id)}
                          >
                            Assign Project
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

      {/* Assignment Dialog */}
      <AssignProject
        open={assignDialogOpen}
        onOpenChange={setAssignDialogOpen}
        projectId={selectedProjectForAssignment || 0}
        onSuccess={() => {
          if (selectedProjectForAssignment) {
            markItemAsUpdated(selectedProjectForAssignment);
          }
          refetchAllData();
          setSelectedProjectForAssignment(null);
        }}
      />
    </div>
  );
}
