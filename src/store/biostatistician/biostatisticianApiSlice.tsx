import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../store";
import type { Milestone, GroupChat } from "../../types";

// Reusing export interfaces from editorApiSlice
export interface PaperStats {
  pending: number;
  upcoming_milestones: number;
  alloted_review: number;
  alloted: number;
}

export interface Paper {
  id: number;
  name: string;
  requirements: string;
  edd: string;
  status?: string;
  review_submit_date?: string;
}

export interface UpcomingMilestone {
  dueDate: string;
  description: string;
  id: number;
  name: string;
  requirements: string;
  edd: string;
}

export interface PendingMessage {
  name: string;
  requirements: string;
  edd: string;
  id: number;
  message: string;
}

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  profilePic: string;
  designation?: string;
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

export interface CreateNoteRequest {
  note: string;
}

export interface Quote {
  id: number;
  amount: number;
  status: string;
  requirement: string;
  createdAt: string;
  modifiedAt: string;
}

export interface ProjectDetails {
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
  Sales: User;
  Client: User & { mobileNumber: string; countryCode: number };
  Researcher: User;
  Manager: User;
  SeriviceType: {
    id: number;
    name: string;
    shortName: string;
  } | null;
  quote: Quote | null;
}

export interface ProjectMilestonesResponse {
  start_date: string;
  end_date: string;
  milestones: Milestone[];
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

type ProjectDetailsResponse = ProjectDetails;

export interface CreateMilestoneRequest {
  milestones: {
    dueDate: string;
    description: string;
  }[];
}

export interface CommonFile {
  id: number;
  name: string;
  url: string;
}

export interface PeerReviewDocument {
  common_file: CommonFile;
}

export interface PeerReview {
  document: PeerReviewDocument;
  status: "REVIEW" | "SENT_BACK" | "APPROVED";
  review_submit_date?: string;
  name: string;
  edd: string;
  requirements: string;
  id: number;
  comments?: string | null;
}

export interface PeerReviewActionRequest {
  note: string;
}

export interface PeerReviewActionResponse {
  id: number;
  project_id: number;
  status: string;
  researcher_id: number;
  reviewer_id: number;
  document_id: number;
  comments: string;
  review_submit_date: string;
  createdAt: string;
  modifiedAt: string;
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

export interface ChatMessage {
  type: "group";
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
  important?: boolean;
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

export interface PeerReviewStats {
  peer_review: number;
  accepted: number;
  reviewed: number;
}

export const biostatisticianApiSlice = createApi({
  reducerPath: "biostatisticianApi",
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
    "PeerReviews",
  ],
  endpoints: (builder) => ({
    // 1. Get paper stats (added as requested)
    getPaperStats: builder.query<PaperStats, string>({
      query: (biostatId) => `staff/${biostatId}/papers/stats`,
      providesTags: ["Projects"],
    }),

    // 3. Get active projects
    getActiveProjects: builder.query<Paper[], string>({
      query: (biostatId) => ({
        url: `papers/${biostatId}/papers`,
        params: { state: "active", status: "alloted" },
      }),
      providesTags: ["Projects"],
    }),

    // // 4. Get new projects
    // getNewProjects: builder.query<Paper[], string>({
    //   query: (biostatId) => ({
    //     url: `biostats/${biostatId}/projects`,
    //     params: { state: "new", status: "alloted" },
    //   }),
    //   providesTags: ["Projects"],
    // }),

    // 5. Get in peer review projects
    getInPeerReviewProjects: builder.query<Paper[], string>({
      query: (biostatId) => ({
        url: `biostats/${biostatId}/projects`,
        params: { status: "review" },
      }),
      providesTags: ["Projects"],
    }),

    // 6. Get upcoming milestones
    getUpcomingMilestones: builder.query<UpcomingMilestone[], string>({
      query: (biostatId) => `biostats/${biostatId}/milestones`,
      providesTags: ["Milestones", "Projects"],
    }),

    // 7. Get pending messages
    getPendingMessages: builder.query<PendingMessage[], string>({
      query: (biostatId) => `biostats/${biostatId}/pending-messages`,
      providesTags: ["ChatMessages", "Projects"],
    }),

    // 8. Create milestones
    createMilestones: builder.mutation<
      Milestone[],
      { userId: string; projectId: string; data: CreateMilestoneRequest }
    >({
      query: ({ userId, projectId, data }) => ({
        url: `biostats/${userId}/projects/${projectId}/milestones`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Milestones", "Projects"],
    }),

    // 9. Create note
    createNote: builder.mutation<
      Note,
      { userId: string; projectId: string; data: CreateNoteRequest }
    >({
      query: ({ userId, projectId, data }) => ({
        url: `biostats/${userId}/projects/${projectId}/notes`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Notes", "Projects"],
    }),

    // 10. Get project details
    getProjectDetails: builder.query<ProjectDetailsResponse, string>({
      query: (projectId) => `projects/${projectId}`,
      providesTags: ["ProjectDetails", "Projects"],
    }),

    // 11. Get project milestones
    getProjectMilestones: builder.query<ProjectMilestonesResponse, string>({
      query: (projectId) => `projects/${projectId}/milestones`,
      providesTags: ["Milestones", "Projects"],
    }),

    // 12. Get project notes
    getProjectNotes: builder.query<Note[], string>({
      query: (projectId) => `projects/${projectId}/notes`,
      providesTags: ["Notes", "Projects"],
    }),

    // 13. Get project files
    getProjectFiles: builder.query<ProjectFile[], string>({
      query: (projectId) => `projects/${projectId}/files`,
      providesTags: ["Files", "Projects"],
    }),

    // 14. Get peer reviews with status "review"
    getPeerReviewsForReview: builder.query<PeerReview[], string>({
      query: (biostatId) => ({
        url: `biostats/${biostatId}/peer-reviews/biostat-reviews`,
        params: { status: "review" },
      }),
      providesTags: ["PeerReviews"],
    }),

    // 15. Get peer reviews with status "sent_back"
    getPeerReviewsSentBack: builder.query<PeerReview[], string>({
      query: (biostatId) => ({
        url: `biostats/${biostatId}/peer-reviews/biostat-reviews`,
        params: { status: "sent_back" },
      }),
      providesTags: ["PeerReviews"],
    }),

    // 16. Send peer review to admin
    sendPeerReviewToAdmin: builder.mutation<
      PeerReviewActionResponse,
      { userId: string; projectId: string; data: PeerReviewActionRequest }
    >({
      query: ({ userId, projectId, data }) => ({
        url: `biostats/${userId}/peer-reviews/${projectId}/send-admin`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["PeerReviews"],
    }),

    // 17. Reject peer review
    rejectPeerReview: builder.mutation<
      PeerReviewActionResponse,
      { userId: string; projectId: string; data: PeerReviewActionRequest }
    >({
      query: ({ userId, projectId, data }) => ({
        url: `biostats/${userId}/peer-reviews/${projectId}/reject-review`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["PeerReviews"],
    }),

    // 18. Fetch group chats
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
      providesTags: ["ChatMessages"],
    }),

    // 19. Fetch chat messages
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

    // 20. Fetch chat files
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

    // 21. Upload a file to a chat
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

    // 22. Send text message
    sendTextMessage: builder.mutation<
      ChatMessage,
      { chatId: string; text: string }
    >({
      query: ({ chatId, text }) => ({
        url: `/chat/${chatId}/send-message`,
        method: "POST",
        body: { type: "text", text },
      }),
      invalidatesTags: ["ChatMessages"],
    }),

    // 23. Get peer reviews with status "accepted"
    getPeerReviewsAccepted: builder.query<
      {
        comments: string | null;
        status: "ACCEPTED";
        reviewer: {
          designation: string;
        };
        name: string;
        edd: string;
        requirements: string;
        id: number;
      }[],
      string
    >({
      query: (userId) => ({
        url: `staff/${userId}/peer-reviews`,
        params: { status: "accepted" },
      }),
      providesTags: ["PeerReviews"],
    }),

    // 24. Get peer reviews with status "reviewed"
    getPeerReviewsReviewed: builder.query<
      {
        comments: string | null;
        status: "SENT_BACK";
        reviewer: {
          designation: string;
        };
        name: string;
        edd: string;
        requirements: string;
        id: number;
      }[],
      string
    >({
      query: (userId) => ({
        url: `staff/${userId}/peer-reviews`,
        params: { status: "reviewed" },
      }),
      providesTags: ["PeerReviews"],
    }),

    // 25. Get peer reviews with status "inprogress"
    getPeerReviewsInProgress: builder.query<Paper[], string>({
      query: (userId) => ({
        url: `staff/${userId}/peer-reviews`,
        params: { status: "inprogress" },
      }),
      providesTags: ["PeerReviews"],
    }),

    // Get peer review statistics
    getPeerReviewStats: builder.query<PeerReviewStats, string>({
      query: (userId) => `staff/${userId}/peer-reviews/stats`,
      providesTags: ["PeerReviews"],
    }),

    // NEW ROUTES TO ADD:

    // Get pending messages for papers
    getPaperPendingMessages: builder.query<PendingMessage[], string>({
      query: (userId) => `papers/${userId}/pending-messages`,
      providesTags: ["ChatMessages", "Projects"],
    }),

    // Get milestones for papers
    getPaperMilestones: builder.query<UpcomingMilestone[], string>({
      query: (userId) => `papers/${userId}/milestones`,
      providesTags: ["Milestones", "Projects"],
    }),

    // Get papers with status "review"
    getPapersInReview: builder.query<Paper[], string>({
      query: (userId) => ({
        url: `papers/${userId}/papers`,
        params: { status: "review" },
      }),
      providesTags: ["Projects"],
    }),

    // Add a new mutation for transferring a paper to technical person
    transferPaperToTechnical: builder.mutation<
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
      { biostatId: string; projectId: string }
    >({
      query: ({ biostatId, projectId }) => ({
        url: `papers/${biostatId}/papers/${projectId}/transfer_technical`,
        method: "PUT",
      }),
      invalidatesTags: ["PeerReviews", "Projects"],
    }),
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
  useGetPaperStatsQuery,
  useGetActiveProjectsQuery,
  // useGetNewProjectsQuery,
  useGetInPeerReviewProjectsQuery,
  useGetUpcomingMilestonesQuery,
  useGetPendingMessagesQuery,
  useCreateMilestonesMutation,
  useCreateNoteMutation,
  useGetProjectDetailsQuery,
  useGetProjectMilestonesQuery,
  useGetProjectNotesQuery,
  useGetProjectFilesQuery,
  useGetPeerReviewsForReviewQuery,
  useGetPeerReviewsSentBackQuery,
  useSendPeerReviewToAdminMutation,
  useRejectPeerReviewMutation,
  useFetchGroupChatsQuery,
  useFetchChatMessagesQuery,
  useFetchChatFilesQuery,
  useUploadChatFileMutation,
  useSendTextMessageMutation,
  useGetPeerReviewsAcceptedQuery,
  useGetPeerReviewsReviewedQuery,
  useGetPeerReviewsInProgressQuery,
  useGetPeerReviewStatsQuery,
  useGetPaperPendingMessagesQuery,
  useGetPaperMilestonesQuery,
  useGetPapersInReviewQuery,
  // Add the export for the new mutation hook
  useTransferPaperToTechnicalMutation,
  useMarkMilestoneDoneMutation,
} = biostatisticianApiSlice;
