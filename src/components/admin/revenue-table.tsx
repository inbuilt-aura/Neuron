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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "react-hot-toast";
import { format } from "date-fns";
import { useGetRevenueProjectsQuery } from "@/src/store/admin/adminApiSlice";

// Keep track of recently updated items
interface UpdatedItem {
  id: number;
  timestamp: number;
}

type MetricKeys = "Total Revenue" | "Received Payment" | "Pending Payments";

interface RevenueTableProps {
  searchQuery: string;
  selectedMetric: MetricKeys;
  onStatsUpdated?: () => void;
}

export function RevenueTable({
  searchQuery,
  selectedMetric,
  onStatsUpdated,
}: RevenueTableProps) {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [updatedItems, setUpdatedItems] = useState<UpdatedItem[]>([]);
  const itemsPerPage = 5;

  // Reset pagination when selected metric changes
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedMetric]);

  // Load updated items from localStorage on component mount
  useEffect(() => {
    const savedItems = localStorage.getItem("revenueUpdatedItems");
    if (savedItems) {
      try {
        const parsedItems = JSON.parse(savedItems);
        setUpdatedItems(parsedItems);
      } catch (e) {
        console.error("Failed to parse updated items from localStorage", e);
      }
    }
  }, []);

  // Determine query parameters based on selected metric
  const getQueryParams = () => {
    switch (selectedMetric) {
      case "Received Payment":
        return { pending: false };
      case "Pending Payments":
        return { pending: true };
      case "Total Revenue":
      default:
        return undefined; // No filter for total revenue
    }
  };

  // API queries
  const {
    data: revenueProjects = [],
    isLoading: isProjectsLoading,
    error: projectsError,
    refetch: refetchProjects,
  } = useGetRevenueProjectsQuery(getQueryParams());

  // Handle API errors
  useEffect(() => {
    if (projectsError) {
      toast.error("Failed to fetch revenue data");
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
      localStorage.setItem("revenueUpdatedItems", JSON.stringify(updatedItems));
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
      case "Pending Payments":
        return [
          "Sr. No.",
          "Name",
          "Sales Representative",
          "Requirements",
          "Next Payment Date",
          "Action",
        ];
      case "Received Payment":
        return [
          "Sr. No.",
          "Name",
          "Sales Representative",
          "Requirements",
          "Total Payment",
          "Action",
        ];
      case "Total Revenue":
      default:
        return [
          "Sr. No.",
          "Name",
          "Sales Representative",
          "Requirements",
          "Total Payment",
          "Action",
        ];
    }
  };

  // Get filtered data based on search query
  const filteredData = useMemo(() => {
    let data = revenueProjects;

    // Apply search filter
    if (searchQuery && data.length > 0) {
      data = data.filter((project) => {
        const name = project.name?.toLowerCase() || "";
        const salesName =
          `${project.Sales.firstName} ${project.Sales.lastName}`.toLowerCase();
        const query = searchQuery.toLowerCase();
        return name.includes(query) || salesName.includes(query);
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
  }, [revenueProjects, searchQuery, updatedItems]);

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
  const handleViewProjectDetails = (projectId: number) => {
    markItemAsUpdated(projectId);
    router.push(`/admin/projects/${projectId}`);
  };

  // Get user initials for avatar fallback
  const getUserInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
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

                  {/* Sales Representative */}
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-8 w-8">
                        <AvatarImage
                          src={project.Sales.profilePic || "/placeholder.svg"}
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

                  {/* Requirement - placeholder text */}
                  <TableCell className="max-w-xs truncate">
                    {project.requirements}
                  </TableCell>

                  {/* Conditional column based on selected metric */}
                  {selectedMetric === "Pending Payments" ? (
                    <TableCell>
                      <span className="rounded-xl bg-[#EA343433] bg-opacity-20 px-2 py-1 text-xs font-medium text-[#EA3434]">
                        {project.NextPayment
                          ? formatDate(project.NextPayment.paymentDate)
                          : "Invalid Date"}
                      </span>
                    </TableCell>
                  ) : (
                    <TableCell className="font-semibold">
                      INR. {project.cost.toLocaleString()}
                    </TableCell>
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
                          onClick={() => handleViewProjectDetails(project.id)}
                        >
                          View Project Details
                        </DropdownMenuItem>
                        {/* Download Report option - leaving for future implementation */}
                        {/* <DropdownMenuItem
                          className="cursor-pointer hover:bg-[#F4F3FF]"
                          onClick={() => handleDownloadReport(project.id)}
                        >
                          Download Report
                        </DropdownMenuItem> */}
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
    </div>
  );
}
