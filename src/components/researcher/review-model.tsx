"use client";

import { useState, useRef, useEffect } from "react";
import { Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "react-hot-toast";
import {
  useCreateRectifyReviewMutation,
  type RectifyResponse,
} from "@/src/store/researcher/researcherApiSlice";

interface ReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  researcherId: string;
  projectId: string;
  onSuccess?: () => void;
}

export function ReviewModal({
  open,
  onOpenChange,
  researcherId,
  projectId,
  onSuccess,
}: ReviewModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [createRectifyReview, { isLoading: isSubmitting }] =
    useCreateRectifyReviewMutation();

  // Reset state when modal opens/closes
  useEffect(() => {
    if (!open) {
      setFile(null);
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

  const handleSubmit = async () => {
    if (!file) {
      toast.error("Please attach a document");
      return;
    }

    // Convert string IDs to numbers
    const numericResearcherId = Number(researcherId);
    const numericProjectId = Number(projectId);

    // Validate the conversion
    if (isNaN(numericResearcherId) || isNaN(numericProjectId)) {
      toast.error("Invalid researcher ID or project ID");
      return;
    }

    try {
      const response: RectifyResponse = await createRectifyReview({
        researcherId: numericResearcherId,
        projectId: numericProjectId,
        file,
      }).unwrap();

      // Check for successful response (presence of id)
      if (response.id) {
        toast.success("Document sent successfully");
        onOpenChange(false);

        if (onSuccess) {
          try {
            await onSuccess();
          } catch (error) {
            console.error("Error in onSuccess callback:", error);
          }
        }
      }
    } catch (error) {
      console.error("Failed to send document for review:", error);
      toast.error("Failed to send document for review");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            Send for Review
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
            disabled={isSubmitting || !file}
            className="bg-[#0D5694] hover:bg-[#0A4475]"
          >
            Send
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
