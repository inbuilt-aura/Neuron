"use client"

import React, { useState, useRef } from "react"
import { Paperclip, Calendar } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { toast } from "react-hot-toast"
import { format } from "date-fns"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { useCreateDocumentRequestMutation } from "../../store/manager/managerApiSlice"

interface RequestDocumentModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  researcherId: string
  projectId: string | number
  onSuccess?: () => void
}

export function RequestDocumentModal({
  open,
  onOpenChange,
  researcherId,
  projectId,
  onSuccess,
}: RequestDocumentModalProps) {
  const [description, setDescription] = useState("")
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined)
  const [file, setFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [createDocumentRequest, { isLoading: isSubmitting }] = useCreateDocumentRequestMutation()

  // Reset state when modal opens/closes
  React.useEffect(() => {
    if (!open) {
      setDescription("")
      setDueDate(undefined)
      setFile(null)
    }
  }, [open])

  const handleFileClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
    }
  }

  const handleSubmit = async () => {
    if (!description) {
      toast.error("Please add a description")
      return
    }

    if (!dueDate) {
      toast.error("Please select a due date")
      return
    }

    if (!researcherId) {
      toast.error("Researcher ID is missing")
      return
    }

    try {
      // Create a default file if none is selected
      const fileToUpload = file || new File([""], "reference.txt", { type: "text/plain" })

      // Ensure projectId is a number
      const projectIdNumber = typeof projectId === "string" ? Number.parseInt(projectId, 10) : projectId

      if (isNaN(Number(projectIdNumber))) {
        toast.error("Invalid project ID")
        return
      }

      // Format date as ISO string
      const formattedDate = dueDate.toISOString()

      const result = await createDocumentRequest({
        researcherId,
        projectId: projectIdNumber,
        description,
        dueDate: formattedDate,
        file: fileToUpload,
      }).unwrap()

      console.log("Document request response:", result)
      toast.success("Document requested successfully")
      onOpenChange(false)

      if (onSuccess) {
        try {
          await onSuccess()
        } catch (error) {
          console.error("Error in onSuccess callback:", error)
        }
      }
    } catch (error) {
      console.error("Failed to request document:", error)
      toast.error("Failed to request document")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <div className="absolute right-4 top-4">
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            variant="ghost"
            size="icon"
            className="rounded-full h-8 w-8 p-0"
          >
           
            <span className="sr-only">Close</span>
          </Button>
        </div>

        <div className="p-0 space-y-6">
          <DialogHeader className="p-0">
            <DialogTitle className="text-xl font-semibold">Request Document</DialogTitle>
            <p className="text-gray-500 text-sm">Lorem ipsum dolor sit amet, consectetur adipiscing elit.</p>
          </DialogHeader>

          {/* File attachment */}
          <div onClick={handleFileClick} className="flex items-center gap-2 p-3 bg-blue-50 rounded-md cursor-pointer">
            <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
              <Paperclip className="h-4 w-4 text-blue-500" />
            </div>
            <span className="text-blue-600 text-sm">{file ? file.name : "Attach Document"}</span>
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              onChange={handleFileChange}
              accept=".pdf,.doc,.docx"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* Description field */}
            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-medium flex items-center">
                Add <span className="text-red-500 ml-1">*</span>
              </label>
              <Input
                id="description"
                placeholder="Enter Text Here"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full"
              />
            </div>

            {/* Date field */}
            <div className="space-y-2">
              <label htmlFor="date" className="text-sm font-medium flex items-center">
                Date <span className="text-red-500 ml-1">*</span>
              </label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    id="date"
                    variant="outline"
                    className={`w-full justify-start text-left font-normal ${!dueDate && "text-muted-foreground"}`}
                  >
                    {dueDate ? format(dueDate, "PPP") : "Pick a date"}
                    <Calendar className="ml-auto h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent mode="single" selected={dueDate} onSelect={setDueDate} initialFocus />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>

        <DialogFooter className="flex justify-between border-t pt-4 mt-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-[1px] border-gray-300"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || !description || !dueDate}
            className="bg-[#0D5694] hover:bg-[#0A4475]"
          >
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

