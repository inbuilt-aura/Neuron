"use client";

import type React from "react";

import { useState, useRef, useEffect } from "react";
import { Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "react-hot-toast";
import {
  useGetReviewersQuery,
  useCreatePeerReviewsMutation,
  type Reviewer,
} from "@/src/store/researcher/researcherApiSlice";

interface PeerReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  researcherId: string;
  projectId: string;
  onSuccess?: () => void;
}

export function PeerReviewModal({
  open,
  onOpenChange,
  researcherId,
  projectId,
  onSuccess,
}: PeerReviewModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [selectedReviewer, setSelectedReviewer] = useState<Reviewer | null>(
    null
  );
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const { data: reviewers = [], isLoading: isLoadingReviewers } =
    useGetReviewersQuery();
  const [createPeerReviews, { isLoading: isSubmitting }] =
    useCreatePeerReviewsMutation();

  // Filter reviewers based on search query
  const filteredReviewers = reviewers.filter((reviewer) => {
    if (!searchQuery.trim()) return true;

    const fullName = `${reviewer.firstName} ${reviewer.lastName}`.toLowerCase();
    const query = searchQuery.toLowerCase();

    return (
      fullName.includes(query) || reviewer.email.toLowerCase().includes(query)
    );
  });

  // Handle click outside search results
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        resultsRef.current &&
        !resultsRef.current.contains(event.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target as Node)
      ) {
        setShowResults(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!open) {
      setSearchQuery("");
      setSelectedReviewer(null);
      setFile(null);
      setShowResults(false);
    }
  }, [open]);

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
    }
  };

  const handleSearchFocus = () => {
    setShowResults(true);
  };

  const handleReviewerSelect = (reviewer: Reviewer) => {
    setSelectedReviewer(reviewer);
    setSearchQuery(`${reviewer.firstName} ${reviewer.lastName}`);
    setShowResults(false);
  };

  const handleSubmit = async () => {
    if (!selectedReviewer) {
      toast.error("Please select a reviewer");
      return;
    }

    if (!file) {
      toast.error("Please attach a document");
      return;
    }

    try {
      await createPeerReviews({
        researcherId,
        projectId,
        file,
        reviewerId: selectedReviewer.id,
      }).unwrap();

      toast.success("Document sent for peer review");
      onOpenChange(false);

      if (onSuccess) {
        try {
          await onSuccess();
        } catch (error) {
          console.error("Error in onSuccess callback:", error);
        }
      }
    } catch (error) {
      console.error("Failed to send document for peer review:", error);
      toast.error("Failed to send document for peer review");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            Send to Peer Review
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* File attachment */}
          <div
            onClick={handleFileClick}
            className={`flex items-center gap-2 ${
              file
                ? "text-blue-500"
                : "text-blue-500 cursor-pointer hover:text-blue-700"
            }`}
          >
            <Paperclip className="h-5 w-5" />
            {file ? (
              <div className="flex items-center gap-2">
                <span>Attached {file.name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-5 w-5 p-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                  }}
                >
                  <X className="h-3 w-3" />
                  <span className="sr-only">Remove file</span>
                </Button>
              </div>
            ) : (
              <span>Attached Document</span>
            )}
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              onChange={handleFileChange}
              accept=".pdf,.doc,.docx"
            />
          </div>

          {/* Reviewer selection */}
          <div className="space-y-2">
            <label htmlFor="reviewer-search" className="text-sm font-medium">
              Select <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Input
                id="reviewer-search"
                ref={searchInputRef}
                placeholder="Search by Name or Mobile No."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={handleSearchFocus}
                className="w-full"
              />

              {/* Search results dropdown */}
              {showResults && (
                <div
                  ref={resultsRef}
                  className="absolute z-10 w-full mt-1 bg-white border rounded-md shadow-lg max-h-60 overflow-auto"
                >
                  {isLoadingReviewers ? (
                    <div className="p-2 text-center text-sm text-gray-500">
                      Loading...
                    </div>
                  ) : filteredReviewers.length === 0 ? (
                    <div className="p-2 text-center text-sm text-gray-500">
                      No reviewers found
                    </div>
                  ) : (
                    filteredReviewers.map((reviewer) => (
                      <div
                        key={`${reviewer.id}-${reviewer.designation}`}
                        className="flex items-center gap-3 p-2 hover:bg-gray-100 cursor-pointer"
                        onClick={() => handleReviewerSelect(reviewer)}
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarImage
                            src={reviewer.profilePic}
                            alt={`${reviewer.firstName} ${reviewer.lastName}`}
                          />
                          <AvatarFallback>
                            {reviewer.firstName.charAt(0)}
                            {reviewer.lastName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium">{`Dr. ${reviewer.firstName} ${reviewer.lastName}`}</div>
                          <div className="text-xs text-gray-500">
                            In Review : {Math.floor(Math.random() * 5) + 10}{" "}
                          
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-[1px] border-[#0B4776]"
         
          >
            <span className="font-bold text-base">Cancel</span>
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || !selectedReviewer || !file}
            className="bg-[#0D5694] hover:bg-[#0A4475]"
          >
            Send
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
