import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../store";
import type { Milestone, Participant, UserProfile } from "../../types";

export interface ResearcherProjectStats {
  pending: number;
  upcoming_milestones: number;
  alloted_review: number;
  alloted: number;
}
export interface RectifyResponse {
  id: number;
  project_id: number;
  status: "REVIEW" | "IN_PROGRESS" | "ACCEPTED";
  researcher_id: number;
  reviewer_id: number;
  document_id: number;
  comments: string | null;
  review_submit_date: string;
  createdAt: string;
  modifiedAt: string;
}
export interface ResearchPaper {
  status: "YET_TO_START" | "IN_PROGRESS" | "REVIEW";
  name: string;
  edd: string;
  requirements: string;
  id: number;
  review_submit_date?: string;
}

export interface PendingMessage {
  name: string;
  requirements: string;
  edd: string;
  id: number;
  message: string;
}

export interface CreateMilestonePayload {
  milestones: {
    dueDate: string;
    description: string;
  }[];
}

export interface ReviewedResponse {
  comments: string;
  reviewer: {
    designation: string;
  };
  name: string;
  edd: string;
  requirements: string;
  id: number;
}

export interface PeerReviewResponse {
  id: number;
  project_id?: number;
  status: "REVIEW" | "IN_PROGRESS" | "ACCEPTED";
  researcher_id?: number;
  reviewer_id?: number;
  document_id?: number;
  comments?: string;
  review_submit_date?: string;
  createdAt?: string;
  modifiedAt?: string;
  name?: string;
  edd?: string;
  requirements?: string;
}

export interface PeerReviewStats {
  peer_review: number;
  accepted: number;
  reviewed: number;
}

export interface Reviewer {
  designation: "TECHNICAL" | "EDITOR" | "BIOSTATISTICIAN";
  firstName: string;
  lastName: string;
  email: string;
  profilePic: string;
  id: number;
}

export interface Quote {
  id: number;
  amount: number;
  status: string;
  requirement: string;
  createdAt: string;
  modifiedAt: string;
}

export interface ServiceType {
  id: number;
  name: string;
  shortName: string;
}

export interface ProjectDetailsResponse {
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
  status: string;
  projectType: string;
  projectServiceTypeId: number | null;
  lastPaymentId: number | null;
  nextPaymentId: number | null;
  approved: boolean;
  createdAt: string;
  modifiedAt: string;
  quote_id: number;
  Sales: UserProfile;
  Client: UserProfile;
  Researcher: UserProfile;
  Manager: UserProfile;
  SeriviceType: ServiceType | null;
  quote: Quote;
}

export interface Note {
  id: number;
  note: string;
  projectId: number;
  createdBy: number;
  createdAt: string;
  modifiedAt: string;
  CreatedBy: {
    User: {
      firstName: string;
      email: string;
      lastName: string;
      id: number;
    };
    designation: string;
  };
}

export interface ProjectFile {
  id: number;
  name: string;
  size: number;
  url: string;
  public_id: string;
  mimetype: string;
  creator_id: number;
}

export interface ProjectMilestonesResponse {
  start_date: string;
  end_date: string;
  milestones: Milestone[];
}

export interface NoteResponse {
  id: number;
  note: string;
  projectId: number;
  createdBy: number;
  createdAt: string;
  modifiedAt: string;
  CreatedBy: {
    firstName: string;
    email: string;
    lastName: string;
    id: number;
    profilePic: string;
    designation: string;
  };
}
export interface TextMessageParams {
  text: string;
}
export interface FileMessageParams {
  name?: string;
  url: string;
  size: number;
  mimetype: string;
  public_id?: string;
  filename?: string;
}
export interface AgreementMessageParams {
  name: string;
  url: string;
  size: number;
  mimetype: string;
  public_id?: string;
  signed: boolean;
}
export interface QuoteMessageParams {
  amount: number;
  status: string;
  requirement: string;
  id?: number;
}
// communication types
export interface ChatMessage {
  type: "group"; // fized for manager
  important?: boolean;
  msg_type: "text" | "file" | "agreement" | "quote";
  msg_params:
    | TextMessageParams
    | FileMessageParams
    | AgreementMessageParams
    | QuoteMessageParams;
  ref_id: string;
  sent_by: {
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      role: string;
    };
    ref_id: number;
    _id: string;
    last_viewed?: string;
  };
  status: "sent" | "delivered" | "read";
  created: string;
  modified: string;
  id: string;
}

export interface GroupChat {
  id: string;
  name: string;
  type: "public";
  participants: Participant[];
  created: string;
  modified: string;
  project_id: number;
  last_message: ChatMessage;
}

export interface DocumentRequestResponse {
  id: number;
  description: string;
  due_date: string;
  reference_doc_id: number;
  client_doc_id: null | number;
  project_id: number;
  client_id: number;
  status: "PENDING" | "COMPLETED" | "REJECTED";
  createdAt: string;
  modifiedAt: string;
}
export interface ChatFile {
  id: number;
  name: string;
  size: number;
  url: string;
  public_id: string;
  mimetype: string;
  creator_id?: number;
}
export const researcherApiSlice = createApi({
  reducerPath: "researcherApi",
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
    "Revenue",
    "ProjectDetails",
    "Files",
    "Notes",
    "Milestones",
    "Payments",
    "Employees",
    "ChatMessages",
    "ChatFiles",
    "Reviewers",
  ],
  endpoints: (builder) => ({
    getResearcherProjectStats: builder.query<ResearcherProjectStats, string>({
      query: (researcherId) => ({
        url: `/researcher/${researcherId}/papers/stats`,
        method: "GET",
      }),
    }),
    getNewAllotedPapers: builder.query<ResearchPaper[], string>({
      query: (researcherId) => ({
        url: `/researcher/${researcherId}/papers?state=new&status=alloted`,
        method: "GET",
      }),
      providesTags: ["Projects"],
    }),
    getActiveAllotedPapers: builder.query<ResearchPaper[], string>({
      query: (researcherId) => ({
        url: `/researcher/${researcherId}/papers?state=active&status=alloted`,
        method: "GET",
      }),
      providesTags: ["Projects"],
    }),
    getReviewPapers: builder.query<ResearchPaper[], string>({
      query: (researcherId) => ({
        url: `/researcher/${researcherId}/papers?status=review`,
        method: "GET",
      }),
      providesTags: ["Projects"],
    }),
    getResearcherMilestones: builder.query<Milestone[], string>({
      query: (researcherId) => ({
        url: `/researcher/${researcherId}/milestones`,
        method: "GET",
      }),
      providesTags: ["Milestones"],
    }),
    getPendingMessages: builder.query<PendingMessage[], string>({
      query: (researcherId) => ({
        url: `/researcher/${researcherId}/pending-messages`,
        method: "GET",
      }),
      providesTags: ["ChatMessages"],
    }),
    createProjectMilestones: builder.mutation<
      Milestone[],
      {
        researcherId: string;
        projectId: string;
        payload: CreateMilestonePayload;
      }
    >({
      query: ({ researcherId, projectId, payload }) => ({
        url: `/researcher/${researcherId}/projects/${projectId}/milestones`,
        method: "POST",
        body: payload,
      }),
      invalidatesTags: ["Milestones"],
    }),
    createPeerReviews: builder.mutation<
      PeerReviewResponse,
      {
        researcherId: string;
        projectId: string;
        file: File;
        reviewerId: number;
      }
    >({
      query: ({ researcherId, projectId, file, reviewerId }) => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("reviewer_id", reviewerId.toString());

        return {
          url: `/researcher/${researcherId}/projects/${projectId}/create-peer-reviews`,
          method: "POST",
          body: formData,
        };
      },
      invalidatesTags: ["Projects"],
    }),
    getReviewers: builder.query<Reviewer[], void>({
      query: () => ({
        url: `/researcher/reviewers`,
        method: "GET",
      }),
      providesTags: ["Reviewers"],
    }),
    getInProgressPeerReviews: builder.query<PeerReviewResponse[], string>({
      query: (researcherId) => ({
        url: `/researcher/${researcherId}/peer-reviews?status=inprogress`,
        method: "GET",
      }),
      providesTags: ["Projects"],
    }),
    getAcceptedPeerReviews: builder.query<PeerReviewResponse[], string>({
      query: (researcherId) => ({
        url: `/researcher/${researcherId}/peer-reviews?status=accepted`,
        method: "GET",
      }),
      providesTags: ["Projects"],
    }),
    getReviewedPeerReviews: builder.query<ReviewedResponse[], string>({
      query: (researcherId) => ({
        url: `/researcher/${researcherId}/peer-reviews?status=reviewed`,
        method: "GET",
      }),
      providesTags: ["Projects"],
    }),
    getPeerReviewStats: builder.query<PeerReviewStats, string>({
      query: (researcherId) => ({
        url: `/researcher/${researcherId}/peer-reviews/stats`,
        method: "GET",
      }),
      providesTags: ["Projects"],
    }),
    getProjectDetails: builder.query<ProjectDetailsResponse, string>({
      query: (projectId) => ({
        url: `/projects/${projectId}`,
        method: "GET",
      }),
      providesTags: ["ProjectDetails"],
    }),
    addProjectNote: builder.mutation<
      NoteResponse,
      {
        researcherId: string;
        projectId: string;
        note: string;
      }
    >({
      query: ({ researcherId, projectId, note }) => ({
        url: `/researcher/${researcherId}/projects/${projectId}/notes`,
        method: "POST",
        body: { note },
      }),
      invalidatesTags: ["Notes"],
    }),
    getProjectMilestones: builder.query<ProjectMilestonesResponse, string>({
      query: (projectId) => ({
        url: `/projects/${projectId}/milestones`,
        method: "GET",
      }),
      providesTags: ["Milestones"],
    }),
    getProjectFiles: builder.query<ProjectFile[], string>({
      query: (projectId) => ({
        url: `/projects/${projectId}/files`,
        method: "GET",
      }),
      providesTags: ["Files"],
    }),
    getProjectNotes: builder.query<Note[], string>({
      query: (projectId) => ({
        url: `/projects/${projectId}/notes`,
        method: "GET",
      }),
      providesTags: ["Notes"],
    }),
    createRectifyReview: builder.mutation<
      RectifyResponse,
      { researcherId: number; projectId: number; file: File }
    >({
      query: ({ researcherId, projectId, file }) => {
        const formData = new FormData();
        formData.append("file", file);

        return {
          url: `/researcher/${researcherId}/projects/${projectId}/rectify`,
          method: "POST",
          body: formData,
        };
      },
      invalidatesTags: ["Projects"],
    }),
    // communication
    fetchGroupChats: builder.query<GroupChat[], void>({
      query: () => ({
        url: "/chat/groups",
        method: "GET",
      }),
      transformResponse: (response: GroupChat[]) => {
        return response.sort(
          (a, b) =>
            new Date(b.modified).getTime() - new Date(a.modified).getTime()
        );
      },
      providesTags: ["ChatMessages"], // Align with chat message updates
    }),

    // Chat messages
    fetchChatMessages: builder.query<ChatMessage[], string>({
      query: (chatId) => ({
        url: `/chat/messages?ref_id=${chatId}`,
        method: "GET",
      }),
      transformResponse: (response: ChatMessage[]) => {
        return response.sort(
          (a, b) =>
            new Date(a.created).getTime() - new Date(b.created).getTime()
        );
      },
      providesTags: ["ChatMessages"],
    }),
    // Fetch chat files
    fetchChatFiles: builder.query<
      ChatFile[],
      { chatId: string; filter?: "sent" | "received" }
    >({
      query: ({ chatId, filter }) => ({
        url: `/chat/${chatId}/files`,
        method: "GET",
        params: filter ? { filter } : undefined,
      }),
      providesTags: ["ChatFiles"],
    }),

    // Upload chat file
    uploadChatFile: builder.mutation<
      ChatMessage,
      { chatId: string; file: File }
    >({
      query: ({ chatId, file }) => {
        const formData = new FormData();
        formData.append("file", file);
        return {
          url: `/chat/${chatId}/upload-file`,
          method: "POST",
          body: formData,
          formData: true,
        };
      },
      invalidatesTags: ["ChatFiles", "ChatMessages"],
    }),
    createDocumentRequest: builder.mutation<
      DocumentRequestResponse,
      {
        researcherId: string;
        projectId: number | string;
        description: string;
        dueDate: string;
        file: File;
      }
    >({
      query: ({ researcherId, projectId, description, dueDate, file }) => {
        if (!researcherId) throw new Error("Researcher ID is missing");
        const formData = new FormData();
        formData.append("file", file);
        formData.append("description", description);
        formData.append("due_date", dueDate);
        const projectIdNumber = Number.parseInt(projectId.toString(), 10);
        return {
          url: `/researcher/${researcherId}/projects/${projectIdNumber}/create-document-request`,
          method: "POST",
          body: formData,
        };
      },
      invalidatesTags: ["Projects", "Files"],
    }),
    // Transfer to technical person
    transferToTechnical: builder.mutation<
      {
        id: number;
        project_id: number;
        status: string;
        desk_id: number;
        researcher_id: number;
        reviewer_id: number;
        document_id: number;
        comments: string | null;
        review_submit_date: string;
        createdAt: string;
        modifiedAt: string;
      },
      { researcherId: string; projectId: string }
    >({
      query: ({ researcherId, projectId }) => ({
        url: `papers/${researcherId}/papers/${projectId}/transfer_technical`,
        method: "PUT",
      }),
      invalidatesTags: ["Projects"],
    }),

    // Transfer to biostatistician
    transferToBiostat: builder.mutation<
      {
        id: number;
        project_id: number;
        status: string;
        desk_id: number;
        researcher_id: number;
        reviewer_id: number;
        document_id: number;
        comments: string | null;
        review_submit_date: string;
        createdAt: string;
        modifiedAt: string;
      },
      { researcherId: string; projectId: string }
    >({
      query: ({ researcherId, projectId }) => ({
        url: `papers/${researcherId}/papers/${projectId}/transfer_biostat`,
        method: "PUT",
      }),
      invalidatesTags: ["Projects"],
    }),

    // Mark milestone as done
    markMilestoneDone: builder.mutation<
      { message: string },
      { researcherId: string; milestoneId: string }
    >({
      query: ({ researcherId, milestoneId }) => ({
        url: `researcher/${researcherId}/milestones/${milestoneId}`,
        method: "PUT",
      }),
      invalidatesTags: ["Milestones", "Projects"],
    }),
  }),
});

export const {
  useGetResearcherProjectStatsQuery,
  useGetNewAllotedPapersQuery,
  useGetActiveAllotedPapersQuery,
  useGetReviewPapersQuery,
  useGetResearcherMilestonesQuery,
  useGetPendingMessagesQuery,
  useCreateProjectMilestonesMutation,
  useCreatePeerReviewsMutation,
  useGetReviewersQuery,
  useGetInProgressPeerReviewsQuery,
  useGetAcceptedPeerReviewsQuery,
  useGetReviewedPeerReviewsQuery,
  useGetPeerReviewStatsQuery,
  useGetProjectDetailsQuery,
  useAddProjectNoteMutation,
  useGetProjectMilestonesQuery,
  useGetProjectFilesQuery,
  useGetProjectNotesQuery,
  useCreateRectifyReviewMutation,
  useCreateDocumentRequestMutation,
  useFetchGroupChatsQuery,
  useFetchChatMessagesQuery,
  useFetchChatFilesQuery,
  useUploadChatFileMutation,
  useTransferToTechnicalMutation,
  useTransferToBiostatMutation,
  useMarkMilestoneDoneMutation,
} = researcherApiSlice;
