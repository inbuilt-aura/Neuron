"use client";

import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  useCreateProjectMilestonesMutation,
  type CreateMilestonePayload,
} from "@/src/store/researcher/researcherApiSlice";
import { toast } from "react-hot-toast";

interface AddMilestoneModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  researcherId: string;
  projectId: string;
  onSuccess?: () => void;
}

// Using a local interface that matches the form state
// (using Date object for the date picker instead of string)
interface MilestoneEntry {
  dueDate: Date | undefined;
  description: string;
}

export function AddMilestoneModal({
  open,
  onOpenChange,
  researcherId,
  projectId,
  onSuccess,
}: AddMilestoneModalProps) {
  const [milestones, setMilestones] = useState<MilestoneEntry[]>([
    { dueDate: undefined, description: "" },
  ]);

  const [createProjectMilestones, { isLoading }] =
    useCreateProjectMilestonesMutation();

  const handleAddMilestone = () => {
    setMilestones([...milestones, { dueDate: undefined, description: "" }]);
  };

  const updateMilestoneDate = (index: number, date: Date | undefined) => {
    const updatedMilestones = [...milestones];
    updatedMilestones[index] = {
      ...updatedMilestones[index],
      dueDate: date,
    };
    setMilestones(updatedMilestones);
  };

  const updateMilestoneDescription = (index: number, description: string) => {
    const updatedMilestones = [...milestones];
    updatedMilestones[index] = {
      ...updatedMilestones[index],
      description,
    };
    setMilestones(updatedMilestones);
  };

  const handleSubmit = async () => {
    // Validate all entries have both date and description
    const isValid = milestones.every(
      (milestone) => milestone.dueDate && milestone.description.trim() !== ""
    );

    if (!isValid) {
      toast.error("Please fill in all milestone fields");
      return;
    }

    try {
      // Format the payload according to the API requirements
      const payload: CreateMilestonePayload = {
        milestones: milestones.map((milestone) => ({
          dueDate: milestone.dueDate
            ? format(milestone.dueDate, "yyyy-MM-dd")
            : "",
          description: milestone.description,
        })),
      };

      await createProjectMilestones({
        researcherId,
        projectId,
        payload,
      }).unwrap();

      toast.success("Milestones added successfully");
      onOpenChange(false);
      setMilestones([{ dueDate: undefined, description: "" }]);

      if (onSuccess) {
        try {
          await onSuccess();
        } catch (error) {
          console.error("Error in onSuccess callback:", error);
          // The milestone was still added successfully, so we don't need to show an error toast here
        }
      }
    } catch (error) {
      console.error("Failed to add milestones:", error);
      toast.error("Failed to add milestones");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Add Milestone</DialogTitle>
         
        </DialogHeader>

        <div className="space-y-4 py-4">
          {milestones.map((milestone, index) => (
            <div key={index} className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label
                  htmlFor={`date-${index}`}
                  className="text-sm font-medium"
                >
                  Date <span className="text-red-500">*</span>
                </label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      id={`date-${index}`}
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !milestone.dueDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {milestone.dueDate
                        ? format(milestone.dueDate, "PPP")
                        : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={milestone.dueDate}
                      onSelect={(date) => updateMilestoneDate(index, date)}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor={`description-${index}`}
                  className="text-sm font-medium"
                >
                  Add <span className="text-red-500">*</span>
                </label>
                <Input
                  id={`description-${index}`}
                  placeholder="Enter Text Here"
                  value={milestone.description}
                  onChange={(e) =>
                    updateMilestoneDescription(index, e.target.value)
                  }
                />
              </div>
            </div>
          ))}

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2 flex items-center gap-1"
            onClick={handleAddMilestone}
          >
            <Plus className="h-4 w-4" />
            <span>Add</span>
          </Button>
        </div>

        <DialogFooter className="flex justify-between sm:justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-[1px] border-[#0B4776]"
            disabled={isLoading}
          >
            <span className="font-bold text-base">Cancel</span>
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            className="bg-[#0B4776] hover:bg-[#0B4776]/90"
            disabled={isLoading}
          >
            <span className="font-bold text-base">
              {isLoading ? "Adding..." : "Done"}
            </span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
