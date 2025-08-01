import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../store";

// Project stats interface for the /admin/projects/stats endpoint
export interface ProjectStats {
  total: number;
  fast_track: number;
  completed: number;
  assess: number;
}

// Project interface matching the provided response structure
export interface AdminProject {
  id: number;
  name: string;
  edd: string;
  startDate: string;
  researcherId: number;
  clientId: number;
  salesId: number;
  managerId: number;
  cost: number;
  requirements: string;
  paymentTillDate: number;
  deskId: number | null;
  editorId: number | null;
  technicalId: number | null;
  biostatId: number | null;
  status:
    | "NEW"
    | "ASSESS"
    | "APPROVED"
    | "IN_PROGRESS"
    | "REVIEW"
    | "DELIVERED"
    | "CLOSED";
  projectType: "REGULAR" | "FAST_TRACK";
  projectServiceTypeId: number | null;
  completionDate: string | null;
  lastPaymentId: number | null;
  nextPaymentId: number | null;
  approved: boolean;
  createdAt: string;
  modifiedAt: string;
  quote_id: number | null;
  Sales: {
    firstName: string;
    lastName: string;
    email: string;
    id: number;
    profilePic: string;
  };
  Client: {
    firstName: string;
    lastName: string;
    email: string;
    id: number;
    profilePic: string;
  };
  Researcher: {
    firstName: string;
    lastName: string;
    email: string;
    id: number;
    profilePic: string;
  };
  Manager: {
    firstName: string;
    lastName: string;
    email: string;
    id: number;
    profilePic: string;
  };
  SeriviceType: {
    id: number;
    name: string;
    shortName: string;
  } | null;
  quote: {
    id: number;
    amount: number;
    status: string;
    requirement: string;
    createdAt: string;
    modifiedAt: string;
  } | null;
}

// Employee interface for the /employees endpoint
export interface Employee {
  approved: boolean;
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  profilePic: string;
  designation?: string;
}

// Role type
export type Role =
  | "SALES"
  | "RESEARCHER"
  | "EDITOR"
  | "TECHNICAL"
  | "BIOSTATISTICIAN";

// Assignment request body interface - updated to match the API format
export interface AssignProjectRequest {
  designation: string;
  user_id: number;
  edd: string;
}

// Revenue stats interface for the /admin/revenue/stats endpoint
export interface RevenueStats {
  total: number;
  received: number;
  pending: number;
}

// Revenue project interface for the /admin/revenue endpoint
export interface RevenueProject {
  name: string;
  id: number;
  cost: number;
  paymentTillDate: number;
  edd: string;
  requirements: string;
  NextPayment?: {
    paymentDate: string;
  };
  Sales: {
    firstName: string;
    lastName: string;
    profilePic: string;
    id: number;
  };
}

// Employee approval request interface
export interface ApproveEmployeeRequest {
  designation: string;
  firstName: string;
  lastName: string;
  email: string;
  id: number;
  profilePic: string;
}

// Add employee request interface
export interface AddEmployeeRequest {
  role: Role;
  firstName: string;
  lastName: string;
  email: string;
  age: number;
  dob: string;
  address: string;
  aadhar: string;
  gender: "MALE" | "FEMALE" | "OTHER";
}

// Update the existing EmployeeDetails interface and add role-specific stats types
export interface EmployeeStats {
  // Common properties for all roles
  revenue?: number;
  created?: number;
  closed?: number;
  leads?: number;
  conversion_rate?: number;

  // Properties for non-sales roles
  completed?: number;
  ongoing?: number;
  edd_missed?: number;
  on_time_delivery?: number;
  reviewed?: number;
}

// Update the EmployeeDetails interface to use the new stats type
export interface EmployeeDetails {
  employee: {
    firstName: string;
    lastName: string;
    profilePic: string;
    role: Role;
    id: number;
  };
  stats: EmployeeStats;
}

// Employee project interface for /employees/{id}/projects
export interface EmployeeProject {
  name: string;
  edd: string;
  status: string;
  startDate: string;
  createdAt: string;
  Client: {
    firstName: string;
    lastName: string;
    profilePic: string;
    email: string;
    id: number;
  };
}

// Papers review interfaces
export interface PaperProject {
  document: {
    common_file: {
      id: number;
      name: string;
      url: string;
    };
  };
  name: string;
  edd: string;
  requirements: string;
  id: number;
}

export interface SuggestionRequest {
  suggestion: string;
}

export interface SuggestionResponse {
  id: number;
  project_id: number;
  status: string;
  desk_id: number;
  researcher_id: number;
  reviewer_id: number;
  document_id: number;
  comments: string;
  review_submit_date: string;
  createdAt: string;
  modifiedAt: string;
}

export const adminApiSlice = createApi({
  reducerPath: "adminApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "https://neuron-dev.onrender.com/v1/",
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).auth.token?.access?.token;
      if (token) {
        headers.set("authorization", `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: [
    "Projects",
    "Employees",
    "Roles",
    "Revenue",
    "EmployeeDetails",
    "Papers",
  ],
  endpoints: (builder) => ({
    // Project statistics
    getProjectStats: builder.query<ProjectStats, void>({
      query: () => "/admin/projects/stats",
      providesTags: ["Projects"],
    }),

    // Get projects with optional filters
    getProjects: builder.query<
      AdminProject[],
      { status?: string; type?: string } | void
    >({
      query: (params) => {
        // Handle the case when params is void
        if (!params) {
          return {
            url: "/admin/projects",
          };
        }

        // When params is provided, include it in the request
        return {
          url: "/admin/projects",
          params,
        };
      },
      providesTags: ["Projects"],
    }),

    // Get project by ID
    getProjectById: builder.query<AdminProject, number>({
      query: (projectId) => `/admin/projects/${projectId}`,
      providesTags: (result, error, projectId) => [
        { type: "Projects", id: projectId },
      ],
    }),

    // Get all available roles
    getRoles: builder.query<Role[], void>({
      query: () => "/roles",
      providesTags: ["Roles"],
    }),

    // Get employees by role
    getEmployeesByRole: builder.query<Employee[], Role>({
      query: (role) => ({
        url: "/employees",
        params: { role },
      }),
      providesTags: (result, error, role) => [{ type: "Employees", id: role }],
    }),

    // Assign project to employees
    assignProject: builder.mutation<
      AdminProject,
      { projectId: number; assignmentData: AssignProjectRequest }
    >({
      query: ({ projectId, assignmentData }) => ({
        url: `/admin/projects/${projectId}/assign`,
        method: "PUT",
        body: assignmentData,
      }),
      invalidatesTags: (result, error, { projectId }) => [
        "Projects",
        { type: "Projects", id: projectId },
      ],
    }),

    // Revenue statistics
    getRevenueStats: builder.query<RevenueStats, void>({
      query: () => "/admin/revenue/stats",
      providesTags: ["Revenue"],
    }),

    // Get revenue projects with optional pending filter
    getRevenueProjects: builder.query<
      RevenueProject[],
      { pending?: boolean } | void
    >({
      query: (params) => {
        // Handle the case when params is void
        if (!params) {
          return {
            url: "/admin/revenue",
          };
        }

        // When params is provided, include it in the request
        return {
          url: "/admin/revenue",
          params,
        };
      },
      providesTags: ["Revenue"],
    }),

    // Approve employee
    approveEmployee: builder.mutation<ApproveEmployeeRequest, number>({
      query: (userId) => ({
        url: `/admin/employees/${userId}/approve`,
        method: "PUT",
      }),
      invalidatesTags: ["Employees"],
    }),

    // Reject employee
    rejectEmployee: builder.mutation<void, number>({
      query: (userId) => ({
        url: `/admin/employees/${userId}/reject`,
        method: "PUT",
      }),
      invalidatesTags: ["Employees"],
    }),

    // Add new employee
    addEmployee: builder.mutation<Employee, AddEmployeeRequest>({
      query: (employeeData) => ({
        url: "/admin/employees/",
        method: "POST",
        body: employeeData,
      }),
      invalidatesTags: ["Employees"],
    }),

    // Get employee details with stats
    getEmployeeDetails: builder.query<
      EmployeeDetails,
      { userId: number; startDate?: string; endDate?: string }
    >({
      query: ({ userId, startDate, endDate }) => {
        const params: Record<string, string> = {};
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;

        return {
          url: `/employees/${userId}/details`,
          params: Object.keys(params).length > 0 ? params : undefined,
        };
      },
      providesTags: (result, error, { userId }) => [
        { type: "EmployeeDetails", id: userId },
      ],
    }),

    // Get employee projects with status filter
    getEmployeeProjects: builder.query<
      EmployeeProject[],
      { userId: number; status?: string }
    >({
      query: ({ userId, status }) => {
        const params: Record<string, string> = {};
        if (status) params.status = status;

        return {
          url: `/employees/${userId}/projects`,
          params: Object.keys(params).length > 0 ? params : undefined,
        };
      },
      providesTags: (result, error, { userId }) => [
        { type: "EmployeeDetails", id: userId },
      ],
    }),

    // Block employee
    blockEmployee: builder.mutation<void, number>({
      query: (userId) => ({
        url: `/admin/employees/${userId}/block`,
        method: "PUT",
      }),
      invalidatesTags: ["Employees", "EmployeeDetails"],
    }),

    // Delete employee
    deleteEmployee: builder.mutation<void, number>({
      query: (userId) => ({
        url: `/admin/employees/${userId}/delete`,
        method: "DELETE",
      }),
      invalidatesTags: ["Employees", "EmployeeDetails"],
    }),

    // Papers review endpoints
    getPapers: builder.query<PaperProject[], void>({
      query: () => "/admin/papers",
      providesTags: ["Papers"],
    }),

    // Add suggestion to paper
    addSuggestion: builder.mutation<
      SuggestionResponse,
      { projectId: number; suggestion: string }
    >({
      query: ({ projectId, suggestion }) => ({
        url: `/admin/papers/${projectId}/suggest`,
        method: "PUT",
        body: { suggestion },
      }),
      invalidatesTags: ["Papers"],
    }),
  }),
});

export const {
  useGetProjectStatsQuery,
  useGetProjectsQuery,
  useGetProjectByIdQuery,
  useGetRolesQuery,
  useGetEmployeesByRoleQuery,
  useAssignProjectMutation,
  useGetRevenueStatsQuery,
  useGetRevenueProjectsQuery,
  useApproveEmployeeMutation,
  useRejectEmployeeMutation,
  useAddEmployeeMutation,
  useGetEmployeeDetailsQuery,
  useGetEmployeeProjectsQuery,
  useBlockEmployeeMutation,
  useDeleteEmployeeMutation,
  useGetPapersQuery,
  useAddSuggestionMutation,
} = adminApiSlice;
