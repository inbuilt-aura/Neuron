"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "react-hot-toast";
import { useCreateNoteMutation } from "@/src/store/biostatistician/biostatisticianApiSlice";

interface AddNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  biostatId: string;
  onSuccess?: () => void;
}

export function AddNoteModal({
  isOpen,
  onClose,
  projectId,
  biostatId,
  onSuccess,
}: AddNoteModalProps) {
  const [note, setNote] = useState("");
  const [createNote, { isLoading }] = useCreateNoteMutation();

  const handleSubmit = async () => {
    if (!note.trim()) {
      toast.error("Please enter a note");
      return;
    }

    try {
      await createNote({
        userId: biostatId,
        projectId,
        data: { note },
      }).unwrap();

      toast.success("Note added successfully");
      setNote("");
      onClose();
      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error("Failed to add note:", error);
      toast.error("Failed to add note");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Note</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <Textarea
            placeholder="Enter your note here..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="min-h-[100px]"
          />
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isLoading || !note.trim()}
            className="bg-[#0B4776] hover:bg-[#0B4776]/90"
          >
            {isLoading ? "Adding..." : "Add Note"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
