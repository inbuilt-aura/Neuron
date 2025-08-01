"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Bell, HelpCircle, Plus, Check, X } from "lucide-react";
import { toast } from "react-hot-toast";
import {
  useGetEmployeesByRoleQuery,
  useApproveEmployeeMutation,
  useRejectEmployeeMutation,
  type Employee,
} from "@/src/store/admin/adminApiSlice";
import { AddEmployeeDialog } from "../../../components/admin/add-employee";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";

interface EmployeeCardProps {
  employee: Employee;
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
  isApproving: boolean;
  isRejecting: boolean;
}

function EmployeeCard({
  employee,
  onApprove,
  onReject,
  isApproving,
  isRejecting,
}: EmployeeCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const router = useRouter();

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const handleEmployeeClick = (id: number) => {
    router.push(`/admin/team-overview/${id}`);
  };

  return (
    <div
      className="relative flex items-center gap-3 mb-3 cursor-pointer hover:bg-gray-100 p-2 rounded-md transition-colors"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => handleEmployeeClick(employee.id)}
    >
      <Avatar className="h-8 w-8 border border-gray-200">
        <AvatarImage
          src={employee.profilePic || "/placeholder.svg"}
          alt={`${employee.firstName} ${employee.lastName}`}
        />
        <AvatarFallback className="bg-gray-200 text-gray-700 text-xs">
          {getInitials(employee.firstName, employee.lastName)}
        </AvatarFallback>
      </Avatar>
      <div className="text-sm flex-1">
        {employee.firstName} {employee.lastName}
      </div>

      {/* Hover Actions - Only show for non-approved employees */}
      {isHovered && !employee.approved && (
        <div className="flex gap-1 z-10" onClick={(e) => e.stopPropagation()}>
          <Button
            size="sm"
            variant="outline"
            className="h-6 w-6 p-0 bg-green-50 border-green-200 hover:bg-green-100"
            onClick={() => onApprove(employee.id)}
            disabled={isApproving || isRejecting}
          >
            <Check className="h-3 w-3 text-green-600" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-6 w-6 p-0 bg-red-50 border-red-200 hover:bg-red-100"
            onClick={() => onReject(employee.id)}
            disabled={isApproving || isRejecting}
          >
            <X className="h-3 w-3 text-red-600" />
          </Button>
        </div>
      )}

      {/* Approved indicator */}
      {employee.approved && (
        <div className="h-4 w-4 bg-green-100 border border-green-200 rounded-full flex items-center justify-center">
          <Check className="h-2 w-2 text-green-600" />
        </div>
      )}
    </div>
  );
}

export default function AdminTeamOverview() {
  const [addEmployeeOpen, setAddEmployeeOpen] = useState(false);

  // Fetch employees data using the API hooks
  const { data: salesEmployees, isLoading: salesLoading } =
    useGetEmployeesByRoleQuery("SALES");
  const { data: researcherEmployees, isLoading: researcherLoading } =
    useGetEmployeesByRoleQuery("RESEARCHER");
  const { data: editorEmployees, isLoading: editorLoading } =
    useGetEmployeesByRoleQuery("EDITOR");
  const { data: biostatEmployees, isLoading: biostatLoading } =
    useGetEmployeesByRoleQuery("BIOSTATISTICIAN");
  const { data: technicalEmployees, isLoading: technicalLoading } =
    useGetEmployeesByRoleQuery("TECHNICAL");

  // Mutations
  const [approveEmployee, { isLoading: isApproving }] =
    useApproveEmployeeMutation();
  const [rejectEmployee, { isLoading: isRejecting }] =
    useRejectEmployeeMutation();

  const handleApprove = async (employeeId: number) => {
    try {
      const response = await approveEmployee(employeeId).unwrap();

      // Check if response has the expected structure for approval (employee object with designation, firstName, lastName, email, id, profilePic)
      if (
        response &&
        typeof response === "object" &&
        "designation" in response &&
        "firstName" in response &&
        "lastName" in response &&
        "email" in response &&
        "id" in response
      ) {
        toast.success("Employee accepted");
      } else {
        toast.error("Unexpected response format. Please try again.");
      }
    } catch (err) {
      console.error("Error approving employee:", err);
      const fetchError = err as FetchBaseQueryError;

      if (fetchError.status === 404) {
        toast.error("Employee not found.");
      } else if (fetchError.status === 400) {
        toast.error("Invalid request. Employee may already be approved.");
      } else if (fetchError.status === "FETCH_ERROR") {
        toast.error(
          "Failed to connect to the server. Please check your internet connection."
        );
      } else {
        toast.error("Failed to approve employee. Please try again.");
      }
    }
  };

  const handleReject = async (employeeId: number) => {
    try {
      await rejectEmployee(employeeId).unwrap();
      // For reject, we expect a 204 status (no content) which means successful deletion
      toast.success("Employee rejected");
    } catch (err) {
      console.error("Error rejecting employee:", err);
      const fetchError = err as FetchBaseQueryError;

      if (fetchError.status === 404) {
        toast.error("Employee not found.");
      } else if (fetchError.status === 400) {
        toast.error("Invalid request. Employee may already be processed.");
      } else if (fetchError.status === "FETCH_ERROR") {
        toast.error(
          "Failed to connect to the server. Please check your internet connection."
        );
      } else {
        toast.error("Failed to reject employee. Please try again.");
      }
    }
  };

  return (
    <div className="bg-white rounded-lg p-6 shadow-sm">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Team Overview</h1>
        <div className="flex gap-4 items-center">
          <Button
            onClick={() => setAddEmployeeOpen(true)}
            className="bg-[#0B4776] hover:bg-[#0B4776]"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Employee
          </Button>
          <button className="p-2 rounded-full bg-gray-100">
            <Bell className="h-5 w-5 text-gray-600" />
          </button>
          <button className="p-2 rounded-full bg-gray-100">
            <HelpCircle className="h-5 w-5 text-gray-600" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-6">
        {/* Sales Person Column */}
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="text-sm font-medium">Sales Person</div>
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold">
              S
            </div>
          </div>
          <div className="max-h-[400px] overflow-y-auto pr-2">
            {salesLoading ? (
              <div className="animate-pulse">Loading...</div>
            ) : (
              salesEmployees?.map((employee) => (
                <EmployeeCard
                  key={employee.id}
                  employee={employee}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  isApproving={isApproving}
                  isRejecting={isRejecting}
                />
              ))
            )}
          </div>
        </div>

        {/* Researcher Column */}
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="text-sm font-medium">Researcher</div>
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-orange-500 text-white text-xs font-bold">
              R
            </div>
          </div>
          <div className="max-h-[400px] overflow-y-auto pr-2">
            {researcherLoading ? (
              <div className="animate-pulse">Loading...</div>
            ) : (
              researcherEmployees?.map((employee) => (
                <EmployeeCard
                  key={employee.id}
                  employee={employee}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  isApproving={isApproving}
                  isRejecting={isRejecting}
                />
              ))
            )}
          </div>
        </div>

        {/* Editor Column */}
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="text-sm font-medium">Editor</div>
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-green-500 text-white text-xs font-bold">
              E
            </div>
          </div>
          <div className="max-h-[400px] overflow-y-auto pr-2">
            {editorLoading ? (
              <div className="animate-pulse">Loading...</div>
            ) : (
              editorEmployees?.map((employee) => (
                <EmployeeCard
                  key={employee.id}
                  employee={employee}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  isApproving={isApproving}
                  isRejecting={isRejecting}
                />
              ))
            )}
          </div>
        </div>

        {/* Biostatistician Column */}
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="text-sm font-medium">Biostatistician</div>
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-500 text-white text-xs font-bold">
              B
            </div>
          </div>
          <div className="max-h-[400px] overflow-y-auto pr-2">
            {biostatLoading ? (
              <div className="animate-pulse">Loading...</div>
            ) : (
              biostatEmployees?.map((employee) => (
                <EmployeeCard
                  key={employee.id}
                  employee={employee}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  isApproving={isApproving}
                  isRejecting={isRejecting}
                />
              ))
            )}
          </div>
        </div>

        {/* Technical Person Column */}
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-4">
            <div className="text-sm font-medium">Technical Person</div>
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-red-500 text-white text-xs font-bold">
              T
            </div>
          </div>
          <div className="max-h-[400px] overflow-y-auto pr-2">
            {technicalLoading ? (
              <div className="animate-pulse">Loading...</div>
            ) : (
              technicalEmployees?.map((employee) => (
                <EmployeeCard
                  key={employee.id}
                  employee={employee}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  isApproving={isApproving}
                  isRejecting={isRejecting}
                />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add Employee Dialog */}
      <AddEmployeeDialog
        open={addEmployeeOpen}
        onOpenChange={setAddEmployeeOpen}
      />
    </div>
  );
}
