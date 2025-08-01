"use client";

import Image from "next/image";
import { useState, useMemo } from "react";
import { X, CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  useGetRolesQuery,
  useGetEmployeesByRoleQuery,
  useAssignProjectMutation,
  type Employee,
  type Role,
} from "@/src/store/admin/adminApiSlice";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";

interface AssignProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: number;
  onSuccess?: () => void;
}

export function AssignProject({
  open,
  onOpenChange,
  projectId,
  onSuccess,
}: AssignProjectDialogProps) {
  const [designation, setDesignation] = useState<Role | "">("");
  const [userId, setUserId] = useState<number | null>(null);
  const [selectedEmployeeName, setSelectedEmployeeName] = useState<string>("");
  const [edd, setEdd] = useState<Date | undefined>(undefined);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isDesignationOpen, setIsDesignationOpen] = useState(false);
  const [isEmployeeOpen, setIsEmployeeOpen] = useState(false);

  // Fetch roles for the designation dropdown
  const { data: roles = [], isLoading: isRolesLoading } = useGetRolesQuery();

  // Fetch employees for the selected role
  const { data: employees = [], isLoading: isEmployeesLoading } =
    useGetEmployeesByRoleQuery(designation as Role, {
      skip: !designation, // Skip query if no designation is selected
    });

  // Mutation to assign the project
  const [assignProject, { isLoading: isAssigning }] =
    useAssignProjectMutation();

  // Filter employees based on search query
  const filteredEmployees = useMemo(() => {
    return employees.filter((employee: Employee) => {
      const fullName =
        `${employee.firstName} ${employee.lastName}`.toLowerCase();
      const matchesSearch = fullName.includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [employees, searchQuery]);

  const handleEmployeeSelect = (employeeId: string) => {
    const employee = employees.find(
      (emp: Employee) => emp.id.toString() === employeeId
    );
    if (employee) {
      setUserId(employee.id);
      setSelectedEmployeeName(`${employee.firstName} ${employee.lastName}`);
      setSearchQuery("");
      setIsEmployeeOpen(false);
    }
  };

  const handleAssign = async () => {
    if (!designation || !userId || !edd) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      // Create the assignment data in the format expected by the API
      const assignmentData = {
        designation: designation,
        user_id: userId,
        edd: format(edd, "yyyy-MM-dd"),
      };

      const response = await assignProject({
        projectId,
        assignmentData,
      }).unwrap();

      // Close the dialog first
      onOpenChange(false);

      // Reset form
      setDesignation("");
      setUserId(null);
      setSelectedEmployeeName("");
      setEdd(undefined);
      setSearchQuery("");

      // Check if response is valid and status is implicitly 200 (unwrap ensures this)
      if (response && typeof response === "object" && "id" in response) {
        // Show toast after dialog is closed
        toast.success("Project assigned successfully");
      }

      if (onSuccess) onSuccess();
    } catch (error) {
      // Type the error properly
      const typedError = error as
        | FetchBaseQueryError
        | { data: { message: string } };
      let errorMessage = "Failed to assign project";

      if (
        "data" in typedError &&
        typedError.data &&
        typeof typedError.data === "object"
      ) {
        errorMessage =
          (typedError.data as { message: string }).message || errorMessage;
      }

      toast.error(errorMessage);
    }
  };

  const handleClose = () => {
    onOpenChange(false);
    // Reset form when closing
    setDesignation("");
    setUserId(null);
    setSelectedEmployeeName("");
    setEdd(undefined);
    setSearchQuery("");
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-[#33333326] backdrop-blur-[6px]"
        onClick={handleClose}
      />
      <div className="relative z-50 w-full max-w-[500px] mx-4">
        <Button
          variant="ghost"
          size="icon"
          className="absolute -right-4 -top-3 rounded-full bg-[#2A2A2A]"
          onClick={handleClose}
        >
          <X className="h-4 w-4 text-white" />
        </Button>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Assign Project</CardTitle>
            <p className="text-gray-500 text-sm">
              Select a designation, assign an employee, and set the delivery
              date.
            </p>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Select Designation */}
              <div>
                <Label htmlFor="designation" className="block mb-2">
                  Select Designation <span className="text-red-500">*</span>
                </Label>

                <Popover
                  open={isDesignationOpen}
                  onOpenChange={setIsDesignationOpen}
                >
                  <PopoverTrigger asChild>
                    <button className="w-full flex items-center justify-between border border-gray-300 rounded-md p-2 bg-white">
                      <span className="text-gray-700">
                        {designation || "Select"}
                      </span>
                      <svg
                        width="15"
                        height="15"
                        viewBox="0 0 15 15"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className={`h-4 w-4 transition-transform ${
                          isDesignationOpen ? "transform rotate-180" : ""
                        }`}
                      >
                        <path
                          d="M3.13523 6.15803C3.3241 5.95657 3.64052 5.94637 3.84197 6.13523L7.5 9.56464L11.158 6.13523C11.3595 5.94637 11.6759 5.95657 11.8648 6.15803C12.0536 6.35949 12.0434 6.67591 11.842 6.86477L7.84197 10.6148C7.64964 10.7951 7.35036 10.7951 7.15803 10.6148L3.15803 6.86477C2.95657 6.67591 2.94637 6.35949 3.13523 6.15803Z"
                          fill="currentColor"
                          fillRule="evenodd"
                          clipRule="evenodd"
                        ></path>
                      </svg>
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[320px] p-0 border rounded-md shadow-md">
                    <div className="p-2">
                      {isRolesLoading ? (
                        <div className="flex items-center justify-center py-4">
                          <Loader2 className="h-5 w-5 animate-spin" />
                        </div>
                      ) : roles.length === 0 ? (
                        <div className="text-center text-gray-500 py-4">
                          No roles available
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {roles
                            .filter((role) => role !== "SALES") // Filter out SALES as it's typically not assignable
                            .map((role) => (
                              <div
                                key={role}
                                className="flex items-center space-x-2 p-2 hover:bg-gray-100 rounded-md"
                              >
                                <input
                                  type="radio"
                                  id={`role-${role}`}
                                  name="designation"
                                  value={role}
                                  checked={designation === role}
                                  onChange={() => {
                                    setDesignation(role);
                                    setUserId(null);
                                    setSelectedEmployeeName("");
                                    setSearchQuery("");
                                    setIsDesignationOpen(false);
                                  }}
                                  className="h-4 w-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                                />
                                <Label
                                  htmlFor={`role-${role}`}
                                  className="cursor-pointer w-full"
                                >
                                  {role}
                                </Label>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>

              <div className="flex space-x-4">
                {/* Select Employee */}
                <div className="flex-1">
                  <Label htmlFor="employee" className="block mb-2">
                    Select Employee <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="employee"
                      placeholder="Search by Name"
                      value={selectedEmployeeName || searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setSelectedEmployeeName(""); // Clear selected employee when user types
                        setUserId(null); // Clear selected user ID when user types
                      }}
                      onClick={() => {
                        if (designation) {
                          setIsEmployeeOpen(true);
                        }
                      }}
                      disabled={!designation}
                      className="w-full"
                    />

                    {isEmployeeOpen && designation && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10 max-h-[200px] overflow-y-auto">
                        {isEmployeesLoading ? (
                          <div className="flex items-center justify-center py-4">
                            <Loader2 className="h-5 w-5 animate-spin" />
                          </div>
                        ) : filteredEmployees.length === 0 ? (
                          <div className="p-3 text-center text-gray-500">
                            No employees found
                          </div>
                        ) : (
                          filteredEmployees.map((employee: Employee) => (
                            <div
                              key={employee.id}
                              className="p-2 hover:bg-gray-100 cursor-pointer"
                              onClick={() => {
                                handleEmployeeSelect(employee.id.toString());
                                setIsEmployeeOpen(false);
                              }}
                            >
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                                  {employee.profilePic ? (
                                    <Image
                                      src={
                                        employee.profilePic ||
                                        "/placeholder.svg"
                                      }
                                      alt={`${employee.firstName} ${employee.lastName}`}
                                      width={32}
                                      height={32}
                                      className="object-cover"
                                    />
                                  ) : (
                                    <span>{employee.firstName[0]}</span>
                                  )}
                                </div>
                                <div>
                                  <div className="font-medium">
                                    {employee.firstName} {employee.lastName}
                                  </div>
                                  <div className="text-sm text-gray-500">
                                    {employee.email}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Add EDD */}
                <div className="flex-1">
                  <Label htmlFor="edd" className="block mb-2">
                    Add EDD <span className="text-red-500">*</span>
                  </Label>
                  <Popover
                    open={isCalendarOpen}
                    onOpenChange={setIsCalendarOpen}
                  >
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal border-gray-300"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {edd ? format(edd, "PPP") : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={edd}
                        onSelect={(date) => {
                          setEdd(date);
                          setIsCalendarOpen(false);
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end mt-6">
                <Button
                  onClick={handleAssign}
                  disabled={isAssigning || !designation || !userId || !edd}
                  className="bg-[#0B4776] hover:bg-[#0B4776]/90"
                >
                  {isAssigning ? "Assigning..." : "Done"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
