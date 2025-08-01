"use client";

import { useState, useEffect } from "react";
import {
  ArrowLeft,
  Bell,
  Question,
  Calendar,
  Files,
  TextAlignLeft,
  Clock,
  File,
  User,
  PencilSimple,
  DownloadSimple,
} from "phosphor-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { format } from "date-fns";
import {
  useGetProjectDetailsQuery,
  useGetProjectNotesQuery,
  useGetProjectMilestonesQuery,
  useGetProjectFilesQuery,
  type ProjectDetailsResponse as ProjectDetails,
  type Note,
  type ProjectFile,
} from "@/src/store/editor/editorApiSlice";
import { MilestonesSection } from "../reuse_components/milestone";
import { useRouter } from "next/navigation";

interface ProjectDetailsProps {
  id: string;
  onBack?: () => void;
}

export function ProjectDetails({ id, onBack }: ProjectDetailsProps) {
  const [activeTab, setActiveTab] = useState<string>("requirement");
  const router = useRouter();

  const { data: project, isLoading: isProjectLoading } =
    useGetProjectDetailsQuery(id, {
      skip: !id,
    });

  const { data: notes, isLoading: isNotesLoading } = useGetProjectNotesQuery(
    id,
    {
      skip: !id,
    }
  );

  const { data: milestonesData, isLoading: isMilestoneLoading } =
    useGetProjectMilestonesQuery(id, {
      skip: !id,
    });

  const { data: files, isLoading: isFilesLoading } = useGetProjectFilesQuery(
    id,
    {
      skip: !id,
    }
  );

  useEffect(() => {
    if (activeTab === "milestones") {
      const milestonesSection = document.getElementById("milestones-section");
      if (milestonesSection) {
        milestonesSection.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, [activeTab]);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "N/A";
    return format(new Date(dateString), "dd/MM/yy");
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "requirement":
        return (
          <div className="space-y-6">
            <Card className="p-6">
              <h4 className="mb-4 flex items-center gap-2 text-base font-medium">
                <TextAlignLeft className="h-5 w-5" />
                Description
              </h4>
              <div className="whitespace-pre-line text-sm text-gray-600">
                {project?.requirements}
              </div>
            </Card>

            {/* Attachments Section */}
            <Card className="p-6">
              <h4 className="mb-4 flex items-center gap-2 text-base font-medium">
                <Files className="h-5 w-5" />
                Attachments
              </h4>
              {isFilesLoading ? (
                <p>Loading attachments...</p>
              ) : files && files.length > 0 ? (
                <div className="space-y-4">
                  {files.map((file: ProjectFile) => (
                    <div
                      key={file.id}
                      className="flex items-center justify-between border-b pb-2"
                    >
                      <div className="flex items-center gap-3">
                        <File className="h-5 w-5 text-gray-500" />
                        <div>
                          <p className="text-sm font-medium">{file.name}</p>
                          <p className="text-xs text-gray-500">
                            {(file.size / 1024 / 1024).toFixed(3)} MB
                          </p>
                        </div>
                      </div>
                      <a href={file.url} download>
                        <Button variant="ghost" size="sm">
                          <DownloadSimple className="h-5 w-5" />
                        </Button>
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No attachments available</p>
              )}
            </Card>
          </div>
        );
      case "project-notes":
        return (
          <Card className="p-6">
            <h4 className="mb-6 flex items-center gap-2 text-base font-medium">
              <PencilSimple className="h-5 w-5" />
              Notes
            </h4>
            <div className="space-y-4 mb-6">
              {isNotesLoading ? (
                <p>Loading notes...</p>
              ) : notes && notes.length > 0 ? (
                notes.map((note: Note) => (
                  <div
                    key={note.id}
                    className="flex flex-col gap-1 border-b pb-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">
                        {`${note.CreatedBy.User.firstName} ${note.CreatedBy.User.lastName}`}
                      </span>
                      <span className="text-sm text-gray-500">
                        {formatDate(note.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">{note.note}</p>
                  </div>
                ))
              ) : (
                <p>No notes available</p>
              )}
            </div>
          </Card>
        );
      case "milestones":
        return (
          <>
            {isMilestoneLoading ? (
              <div id="milestones-section">Loading milestones...</div>
            ) : milestonesData && milestonesData.milestones.length > 0 ? (
              <MilestonesSection
                projectEdd={milestonesData.end_date}
                projectCreatedAt={milestonesData.start_date}
                milestones={milestonesData.milestones}
              />
            ) : (
              <div id="milestones-section">No milestone data available</div>
            )}
          </>
        );
      default:
        return null;
    }
  };

  if (isProjectLoading || !project) {
    return (
      <div className="flex items-center justify-center h-screen">
        Loading project details...
      </div>
    );
  }

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      router.push("/biostatistician/projects");
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b px-6 py-4">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="-ml-2"
            onClick={handleBack}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold">Project Details</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" className="rounded-full">
            <Bell className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full">
            <Question className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="flex flex-1 gap-6 p-6 overflow-hidden">
        <Card className="w-[400px] bg-gray-50">
          <div className="p-6">
            <Card className="mb-6 p-4">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-blue-50 p-2">
                  <Files className="h-6 w-6 text-blue-500" />
                </div>
                <h3 className="text-lg font-semibold">{project.name}</h3>
              </div>
            </Card>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Clock className="h-4 w-4" />
                  <span>Status</span>
                </div>
                <div className="flex items-center gap-2">
                  <div
                    className={`h-2 w-2 rounded-full ${
                      project.status === "APPROVED"
                        ? "bg-green-400"
                        : "bg-yellow-400"
                    }`}
                  />
                  <span className="text-sm font-medium">{project.status}</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Calendar className="h-4 w-4" />
                  <span>EDD</span>
                </div>
                <span className="text-sm font-medium">
                  {formatDate(project.edd)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <File className="h-4 w-4" />
                  <span>Project Type</span>
                </div>
                <span className="text-sm font-medium">
                  {project.projectType}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <User className="h-4 w-4" />
                  <span>Researcher Allotted</span>
                </div>
                <div className="flex items-center gap-2">
                  <Avatar className="h-6 w-6">
                    <AvatarImage
                      src={project.Researcher?.profilePic ?? "/placeholder.svg"}
                    />
                    <AvatarFallback>
                      {project.Researcher
                        ? getInitials(
                            project.Researcher.firstName,
                            project.Researcher.lastName
                          )
                        : "NA"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium">
                    {project.Researcher
                      ? `${project.Researcher.firstName} ${project.Researcher.lastName}`
                      : "No Researcher"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <User className="h-4 w-4" />
                  <span>Client</span>
                </div>
                <div className="flex items-center gap-2">
                  <Avatar className="h-6 w-6">
                    <AvatarImage
                      src={project.Client?.profilePic ?? "/placeholder.svg"}
                    />
                    <AvatarFallback>
                      {getInitials(
                        project.Client.firstName,
                        project.Client.lastName
                      )}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium">
                    {`${project.Client.firstName} ${project.Client.lastName}`}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <User className="h-4 w-4" />
                  <span>Sales Person</span>
                </div>
                <div className="flex items-center gap-2">
                  <Avatar className="h-6 w-6">
                    <AvatarImage
                      src={project.Sales?.profilePic ?? "/placeholder.svg"}
                    />
                    <AvatarFallback>
                      {project.Sales
                        ? getInitials(
                            project.Sales.firstName,
                            project.Sales.lastName
                          )
                        : "NA"}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium">
                    {project.Sales
                      ? `${project.Sales.firstName} ${project.Sales.lastName}`
                      : "No Sales Person"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <div className="flex-1 overflow-y-auto">
          <div className="mb-6 flex gap-2 bg-gray-100 p-1 rounded-lg">
            {["Requirement", "Project Notes", "Milestones"].map((tab) => {
              const tabId = tab.toLowerCase().replace(" ", "-");
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tabId)}
                  className={`flex-1 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                    activeTab === tabId
                      ? "bg-white text-black shadow-sm"
                      : "text-[#71717A] hover:bg-gray-200"
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {renderTabContent()}
        </div>
      </div>
    </div>
  );
}
