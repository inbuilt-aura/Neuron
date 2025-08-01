"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { format, parseISO } from "date-fns";
import {
  CalendarIcon,
  Bell,
  HelpCircle,
  ArrowLeft,
  Briefcase,
  MoreVertical,
  Search,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "react-hot-toast";
import {
  useGetEmployeeDetailsQuery,
  useGetEmployeeProjectsQuery,
  useBlockEmployeeMutation,
  useDeleteEmployeeMutation,
  type Role,
  type EmployeeProject,
} from "@/src/store/admin/adminApiSlice";

export default function AdminEmployeeDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const employeeId = Array.isArray(id)
    ? Number.parseInt(id[0])
    : Number.parseInt(id || "0");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("completed");
  const [fromDate, setFromDate] = useState<Date | undefined>(
    new Date(new Date().setDate(new Date().getDate() - 30))
  );
  const [toDate, setToDate] = useState<Date | undefined>(new Date());

  const startDate = fromDate
    ? format(fromDate, "yyyy-MM-dd")
    : format(
        new Date(new Date().setDate(new Date().getDate() - 30)),
        "yyyy-MM-dd"
      );
  const endDate = toDate
    ? format(toDate, "yyyy-MM-dd")
    : format(new Date(), "yyyy-MM-dd");

  // API queries
  const {
    data: employeeDetails,
    isLoading: detailsLoading,
    refetch: refetchDetails,
  } = useGetEmployeeDetailsQuery({
    userId: employeeId,
    startDate,
    endDate,
  });

  // Get projects based on active tab and employee role
  const getProjectStatus = (tab: string, role?: Role): string | undefined => {
    if (!role) return undefined;

    switch (role) {
      case "SALES":
        return tab === "completed"
          ? "CLOSED"
          : tab === "ongoing"
          ? "IN_PROGRESS"
          : undefined;
      case "RESEARCHER":
      case "EDITOR":
      case "BIOSTATISTICIAN":
      case "TECHNICAL":
        return tab === "completed"
          ? "CLOSED"
          : tab === "ongoing"
          ? "IN_PROGRESS"
          : undefined;
      default:
        return undefined;
    }
  };

  const {
    data: projects = [],
    isLoading: projectsLoading,
    refetch: refetchProjects,
  } = useGetEmployeeProjectsQuery({
    userId: employeeId,
    status: getProjectStatus(activeTab, employeeDetails?.employee.role),
  });

  // Mutations
  const [blockEmployee, { isLoading: isBlocking }] = useBlockEmployeeMutation();
  const [deleteEmployee, { isLoading: isDeleting }] =
    useDeleteEmployeeMutation();

  // Refetch when dates change
  useEffect(() => {
    if (fromDate && toDate) {
      refetchDetails();
      refetchProjects();
    }
  }, [fromDate, toDate, refetchDetails, refetchProjects]);

  // Handle admin actions
  const handleBlockEmployee = async () => {
    try {
      await blockEmployee(employeeId).unwrap();
      toast.success("Employee blocked successfully");
    } catch (err) {
      console.error("Block employee error:", err);
      toast.error("Failed to block employee");
    }
  };

  const handleDeleteEmployee = async () => {
    if (
      window.confirm(
        "Are you sure you want to delete this employee? This action cannot be undone."
      )
    ) {
      try {
        await deleteEmployee(employeeId).unwrap();
        toast.success("Employee deleted successfully");
        router.push("/admin/team-overview");
      } catch (err) {
        console.error("Delete employee error:", err);
        toast.error("Failed to delete employee");
      }
    }
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const formatDateDisplay = (date: Date | undefined) =>
    date ? format(date, "MMMM do, yyyy") : "";

  const formatDate = (dateString: string | null) =>
    dateString ? format(parseISO(dateString), "dd/MM/yyyy") : "-";

  const filterProjects = (projects: EmployeeProject[]) => {
    if (!searchQuery) return projects;
    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        `${project.Client?.firstName} ${project.Client?.lastName}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
    );
  };

  const filteredProjects = filterProjects(projects);

  if (detailsLoading) {
    return <div className="p-8 text-center">Loading employee details...</div>;
  }

  if (!employeeDetails?.employee) {
    return <div className="p-8 text-center">Employee not found</div>;
  }

  const { employee, stats } = employeeDetails;
  const employeeRole = employee.role;

  return (
    <div className="p-6 max-w-7xl mx-auto bg-white min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/admin/team-overview")}
            className="text-gray-500 hover:text-gray-700"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-semibold">Employee Details</h1>
        </div>
        <div className="flex gap-2">
          <button className="p-2 rounded-full bg-gray-100">
            <Bell className="h-5 w-5 text-gray-600" />
          </button>
          <button className="p-2 rounded-full bg-gray-100">
            <HelpCircle className="h-5 w-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Employee Info Section - White Background */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12 border-2 border-blue-500">
              <AvatarImage
                src={employee.profilePic || "/placeholder.svg"}
                alt={`${employee.firstName} ${employee.lastName}`}
              />
              <AvatarFallback className="bg-blue-500 text-white font-semibold">
                {getInitials(employee.firstName, employee.lastName)}
              </AvatarFallback>
            </Avatar>
            <div className="flex items-center gap-4">
              <span className="font-semibold text-lg text-gray-900">
                Dr. {employee.firstName} {employee.lastName}
              </span>
              <div className="flex items-center gap-2 text-gray-600">
                <Briefcase className="h-4 w-4" />
                <span className="text-sm">
                  {employeeRole === "SALES"
                    ? "Sales Person"
                    : employeeRole === "RESEARCHER"
                    ? "Researcher"
                    : employeeRole === "EDITOR"
                    ? "Editor"
                    : employeeRole === "BIOSTATISTICIAN"
                    ? "Biostatistician"
                    : "Technical Person"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-[180px] justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {fromDate ? (
                    formatDateDisplay(fromDate)
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={fromDate}
                  onSelect={setFromDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            <span>To</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-[180px] justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {toDate ? (
                    formatDateDisplay(toDate)
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={toDate}
                  onSelect={(date) => {
                    if (fromDate && date && date <= fromDate) {
                      toast.error("End date must be after start date");
                      return;
                    }
                    setToDate(date);
                  }}
                  initialFocus
                  disabled={(date) => (fromDate ? date < fromDate : false)}
                />
              </PopoverContent>
            </Popover>

            {/* Admin Actions Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={handleBlockEmployee}
                  disabled={isBlocking}
                  className="text-orange-600 hover:text-orange-700 cursor-pointer"
                >
                  Block User
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleDeleteEmployee}
                  disabled={isDeleting}
                  className="text-red-600 hover:text-red-700 cursor-pointer"
                >
                  Delete User
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Metrics Section - White Background with Clean Layout */}
        <div className="grid grid-cols-5 mt-8 gap-6">
          {employeeRole === "SALES" && (
            <>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">
                  Project Conversion Rate
                </div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.conversion_rate ?? 0}%
                </div>
              </div>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">Closed Project</div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.closed ?? 0}
                </div>
              </div>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">
                  Created Project
                </div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.created ?? 0}
                </div>
              </div>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">
                  Total Generated Revenue
                </div>
                <div className="text-4xl font-bold text-gray-900">
                  ₹ {stats?.revenue?.toLocaleString() ?? "0"}
                </div>
              </div>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">Lead Added</div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.leads ?? 0}
                </div>
              </div>
            </>
          )}

          {employeeRole === "RESEARCHER" && (
            <>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">
                  Completed Project
                </div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.completed ?? 0}
                </div>
              </div>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">
                  Ongoing Project
                </div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.ongoing ?? 0}
                </div>
              </div>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">EDD Missed</div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.edd_missed ?? 0}
                </div>
              </div>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">
                  On Time Project Delivery
                </div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.on_time_delivery ?? 0}
                </div>
              </div>
            </>
          )}

          {(employeeRole === "EDITOR" ||
            employeeRole === "BIOSTATISTICIAN" ||
            employeeRole === "TECHNICAL") && (
            <>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">
                  Completed Project
                </div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.completed ?? 0}
                </div>
              </div>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">
                  Ongoing Project
                </div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.ongoing ?? 0}
                </div>
              </div>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">EDD Missed</div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.edd_missed ?? 0}
                </div>
              </div>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">
                  On Time Project Delivery
                </div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.on_time_delivery ?? 0}
                </div>
              </div>
              <div className="text-center">
                <div className="text-gray-500 text-sm mb-2">
                  Project Reviewed
                </div>
                <div className="text-4xl font-bold text-gray-900">
                  {stats?.reviewed ?? 0}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Projects Section */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="flex justify-between items-center mb-4">
            <TabsList className="bg-gray-100">
              {employeeRole === "SALES" ? (
                <>
                  <TabsTrigger value="completed" className="px-4">
                    Created Project
                  </TabsTrigger>
                  <TabsTrigger value="ongoing" className="px-4">
                    Closed Project
                  </TabsTrigger>
                </>
              ) : (
                <>
                  <TabsTrigger value="completed" className="px-4">
                    Completed Project
                  </TabsTrigger>
                  <TabsTrigger value="ongoing" className="px-4">
                    Ongoing Project
                  </TabsTrigger>
                </>
              )}
            </TabsList>
            <div className="relative">
              <input
                type="text"
                placeholder="Search"
                className="pl-8 pr-4 py-2 border rounded-md"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <div className="absolute left-3 top-2.5">
                <Search className="h-4 w-4 text-gray-400" />
              </div>
            </div>
          </div>

          <TabsContent value="completed" className="mt-0">
            <div className="border rounded-md">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      Sr. No.
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      Project Name
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      Total Payment
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      EDD
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      Client Name
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      Start Date
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {projectsLoading ? (
                    <tr>
                      <td colSpan={7} className="text-center py-4">
                        Loading projects...
                      </td>
                    </tr>
                  ) : filteredProjects && filteredProjects.length > 0 ? (
                    filteredProjects.map((project, index) => (
                      <tr key={index} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-4">{index + 1}</td>
                        <td className="py-3 px-4">{project.name}</td>
                        <td className="py-3 px-4">INR. 1200</td>
                        <td className="py-3 px-4">
                          <span className="bg-red-100 text-red-800 px-2 py-1 rounded-md text-sm">
                            {formatDate(project.edd)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarImage
                                src={
                                  project.Client?.profilePic ||
                                  "/placeholder.svg"
                                }
                                alt={`${project.Client?.firstName} ${project.Client?.lastName}`}
                              />
                              <AvatarFallback>
                                {project.Client
                                  ? getInitials(
                                      project.Client.firstName,
                                      project.Client.lastName
                                    )
                                  : "CL"}
                              </AvatarFallback>
                            </Avatar>
                            <span>
                              {project.Client?.firstName}{" "}
                              {project.Client?.lastName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-sm">
                            {formatDate(project.startDate)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="text-center py-4">
                        No projects found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex justify-between items-center mt-4">
              <Button variant="outline" size="sm">
                Previous
              </Button>
              <div className="text-sm text-gray-500">
                Page 1 of {Math.ceil((filteredProjects?.length || 0) / 10) || 1}
              </div>
              <Button variant="outline" size="sm">
                Next
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="ongoing" className="mt-0">
            <div className="border rounded-md">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      Sr. No.
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      Project Name
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      Total Payment
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      EDD
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      Client Name
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      Start Date
                    </th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {projectsLoading ? (
                    <tr>
                      <td colSpan={7} className="text-center py-4">
                        Loading projects...
                      </td>
                    </tr>
                  ) : filteredProjects && filteredProjects.length > 0 ? (
                    filteredProjects.map((project, index) => (
                      <tr key={index} className="border-b hover:bg-gray-50">
                        <td className="py-3 px-4">{index + 1}</td>
                        <td className="py-3 px-4">{project.name}</td>
                        <td className="py-3 px-4">INR. 1200</td>
                        <td className="py-3 px-4">
                          <span className="bg-red-100 text-red-800 px-2 py-1 rounded-md text-sm">
                            {formatDate(project.edd)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarImage
                                src={
                                  project.Client?.profilePic ||
                                  "/placeholder.svg"
                                }
                                alt={`${project.Client?.firstName} ${project.Client?.lastName}`}
                              />
                              <AvatarFallback>
                                {project.Client
                                  ? getInitials(
                                      project.Client.firstName,
                                      project.Client.lastName
                                    )
                                  : "CL"}
                              </AvatarFallback>
                            </Avatar>
                            <span>
                              {project.Client?.firstName}{" "}
                              {project.Client?.lastName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-md text-sm">
                            {formatDate(project.startDate)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="text-center py-4">
                        No projects found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex justify-between items-center mt-4">
              <Button variant="outline" size="sm">
                Previous
              </Button>
              <div className="text-sm text-gray-500">
                Page 1 of {Math.ceil((filteredProjects?.length || 0) / 10) || 1}
              </div>
              <Button variant="outline" size="sm">
                Next
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
