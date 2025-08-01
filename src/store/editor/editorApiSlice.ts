import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../store";
import type { Milestone, GroupChat } from "../../types";

// Define types for the API responses
export interface PaperStats {
  pending: number;
  upcoming_milestones: number;
  alloted_review: number;
  alloted: number;
}

export interface Paper {
  status?: string;
  name: string;
  edd: string;
  requirements: string;
  id: number;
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

// First, let's update the User interface to include firstName and lastName
export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  profilePic: string;
  designation?: string;
}

// Update the CreatedByWithUser and CreatedByDirect interfaces to ensure type safety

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

// Update the ProjectMilestonesResponse interface to ensure compatibility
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

export type ProjectDetailsResponse = ProjectDetails;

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

// Chat related interfaces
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
  type: "group"; // fized for manager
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
  creator_id?: number; // Optional
}

export const editorApiSlice = createApi({
  reducerPath: "editorApi",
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
    // 1. Get paper stats
    getPaperStats: builder.query<PaperStats, string>({
      query: (editorId) => `papers/${editorId}/papers/stats`,
      providesTags: ["Projects"],
    }),

    // 2. Get active papers
    getActivePapers: builder.query<Paper[], string>({
      query: (editorId) => ({
        url: `papers/${editorId}/papers`,
        params: { state: "active", status: "alloted" },
      }),
      providesTags: ["Projects"],
    }),

    // 3. Get new papers
    getNewPapers: builder.query<Paper[], string>({
      query: (editorId) => ({
        url: `papers/${editorId}/papers`,
        params: { state: "new", status: "alloted" },
      }),
      providesTags: ["Projects"],
    }),

    // 4. Get in peer review papers
    getInPeerReviewPapers: builder.query<Paper[], string>({
      query: (editorId) => ({
        url: `papers/${editorId}/papers`,
        params: { status: "review" },
      }),
      providesTags: ["Projects"],
    }),

    // 5. Get upcoming milestones
    getUpcomingMilestones: builder.query<UpcomingMilestone[], string>({
      query: (editorId) => `papers/${editorId}/milestones`,
      providesTags: ["Milestones", "Projects"],
    }),

    // 6. Get pending messages
    getPendingMessages: builder.query<PendingMessage[], string>({
      query: (editorId) => `papers/${editorId}/pending-messages`,
      providesTags: ["ChatMessages", "Projects"],
    }),

    // 7. Create milestones
    createMilestones: builder.mutation<
      Milestone[],
      { userId: string; projectId: string; data: CreateMilestoneRequest }
    >({
      query: ({ userId, projectId, data }) => ({
        url: `papers/${userId}/projects/${projectId}/milestones`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Milestones", "Projects"],
    }),

    // 8. Create note
    createNote: builder.mutation<
      Note,
      { userId: string; projectId: string; data: CreateNoteRequest }
    >({
      query: ({ userId, projectId, data }) => ({
        url: `papers/${userId}/projects/${projectId}/notes`,
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Notes", "Projects"],
    }),

    // The following are the four routes that need to be implemented for the editor role:

    // 9. Get project details
    getProjectDetails: builder.query<ProjectDetailsResponse, string>({
      query: (projectId) => `projects/${projectId}`,
      providesTags: ["ProjectDetails", "Projects"],
    }),

    // 10. Get project milestones
    getProjectMilestones: builder.query<ProjectMilestonesResponse, string>({
      query: (projectId) => `projects/${projectId}/milestones`,
      providesTags: ["Milestones", "Projects"],
    }),

    // 11. Get project notes
    getProjectNotes: builder.query<Note[], string>({
      query: (projectId) => `projects/${projectId}/notes`,
      providesTags: ["Notes", "Projects"],
    }),

    // 12. Get project files
    getProjectFiles: builder.query<ProjectFile[], string>({
      query: (projectId) => `projects/${projectId}/files`,
      providesTags: ["Files", "Projects"],
    }),

    // 13. Get peer reviews with status "review"
    getPeerReviewsForReview: builder.query<PeerReview[], string>({
      query: (userId) => ({
        url: `peer-reviews/${userId}/peer-reviews/editor-reviews`,
        params: { status: "review" },
      }),
      providesTags: ["PeerReviews"],
    }),

    // 14. Get peer reviews with status "sent_back"
    getPeerReviewsSentBack: builder.query<PeerReview[], string>({
      query: (userId) => ({
        url: `peer-reviews/${userId}/peer-reviews/editor-reviews`,
        params: { status: "sent_back" },
      }),
      providesTags: ["PeerReviews"],
    }),

    // 15. Send peer review to admin
    sendPeerReviewToAdmin: builder.mutation<
      PeerReviewActionResponse,
      { userId: string; projectId: string; data: PeerReviewActionRequest }
    >({
      query: ({ userId, projectId, data }) => ({
        url: `peer-reviews/${userId}/peer-reviews/${projectId}/send-admin`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["PeerReviews"],
    }),

    // 16. Reject peer review
    rejectPeerReview: builder.mutation<
      PeerReviewActionResponse,
      { userId: string; projectId: string; data: PeerReviewActionRequest }
    >({
      query: ({ userId, projectId, data }) => ({
        url: `peer-reviews/${userId}/peer-reviews/${projectId}/reject-review`,
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["PeerReviews"],
    }),

    // Chat functionality endpoints
    // 17. Fetch group chats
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

    // 18. Fetch chat messages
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

    // 19. Fetch chat files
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

    /**
     * 20. Upload a file to a chat
     * Supports common document formats including:
     * - PDF (.pdf)
     * - Microsoft Word (.doc, .docx)
     * - Microsoft Excel (.xls, .xlsx)
     * - Microsoft PowerPoint (.ppt, .pptx)
     * - Text files (.txt)
     * - Images (.jpg, .jpeg, .png)
     * - And other common document formats
     */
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

    // 21. Send text message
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
    //22.Accept
    acceptPeerReview: builder.query<
      PeerReviewActionResponse,
      { userId: string; projectId: string }
    >({
      query: ({ userId, projectId }) => ({
        url: `peer-reviews/${userId}/peer-reviews/${projectId}/accept-review`,
        method: "GET",
      }),
      providesTags: ["PeerReviews"],
    }),

    // 18. Transfer to technical
    transferToTechnical: builder.mutation<
      PeerReviewActionResponse,
      { editorId: string; projectId: string }
    >({
      query: ({ editorId, projectId }) => ({
        url: `papers/${editorId}/papers/${projectId}/transfer_technical`,
        method: "PUT",
      }),
      invalidatesTags: ["PeerReviews", "Projects"],
    }),

    // 19. Transfer to biostat
    transferToBiostat: builder.mutation<
      PeerReviewActionResponse,
      { editorId: string; projectId: string }
    >({
      query: ({ editorId, projectId }) => ({
        url: `papers/${editorId}/papers/${projectId}/transfer_biostat`,
        method: "PUT",
      }),
      invalidatesTags: ["PeerReviews", "Projects"],
    }),
  }),
});

// Export the auto-generated hooks for the endpoints
export const {
  useGetPaperStatsQuery,
  useGetActivePapersQuery,
  useGetNewPapersQuery,
  useGetInPeerReviewPapersQuery,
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
  useAcceptPeerReviewQuery,
  useTransferToTechnicalMutation,
  useTransferToBiostatMutation,
} = editorApiSlice;
