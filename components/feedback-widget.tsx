"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { MessageCircle, Send, Star, ThumbsUp, Bug, Lightbulb } from "lucide-react"

type FeedbackType = "bug" | "feature" | "general" | "rating"

interface FeedbackWidgetProps {
  onSubmitFeedback?: (feedback: { type: FeedbackType; message: string; rating?: number }) => void
}

export function FeedbackWidget({ onSubmitFeedback }: FeedbackWidgetProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [feedbackType, setFeedbackType] = useState<FeedbackType>("general")
  const [message, setMessage] = useState("")
  const [rating, setRating] = useState(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)

  const handleSubmit = async () => {
    if (!message.trim() && feedbackType !== "rating") return

    setIsSubmitting(true)

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000))

    if (onSubmitFeedback) {
      onSubmitFeedback({
        type: feedbackType,
        message: message.trim(),
        rating: feedbackType === "rating" ? rating : undefined,
      })
    }

    // Track feedback submission (basic analytics)
    if (typeof window !== "undefined" && window.localStorage) {
      const feedbackCount = Number.parseInt(localStorage.getItem("feedback-submissions") || "0") + 1
      localStorage.setItem("feedback-submissions", feedbackCount.toString())
    }

    setIsSubmitted(true)
    setIsSubmitting(false)

    // Reset form after delay
    setTimeout(() => {
      setIsSubmitted(false)
      setMessage("")
      setRating(0)
      setFeedbackType("general")
      setIsOpen(false)
    }, 2000)
  }

  const feedbackTypes = [
    { type: "bug" as const, label: "Bug Report", icon: <Bug className="h-4 w-4" />, color: "destructive" as const },
    {
      type: "feature" as const,
      label: "Feature Request",
      icon: <Lightbulb className="h-4 w-4" />,
      color: "default" as const,
    },
    {
      type: "rating" as const,
      label: "Rate Experience",
      icon: <Star className="h-4 w-4" />,
      color: "secondary" as const,
    },
    {
      type: "general" as const,
      label: "General Feedback",
      icon: <MessageCircle className="h-4 w-4" />,
      color: "outline" as const,
    },
  ]

  return (
    <>
      {/* Floating feedback button */}
      <div className="fixed bottom-4 right-4 z-40">
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-full shadow-lg">
              <MessageCircle className="h-4 w-4 mr-2" />
              Feedback
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                Share Your Feedback
              </DialogTitle>
              <DialogDescription>Help us improve your habit tracking experience</DialogDescription>
            </DialogHeader>

            {!isSubmitted ? (
              <div className="space-y-4">
                {/* Feedback Type Selection */}
                <div>
                  <label className="text-sm font-medium mb-2 block">What type of feedback?</label>
                  <div className="grid grid-cols-2 gap-2">
                    {feedbackTypes.map((type) => (
                      <Button
                        key={type.type}
                        variant={feedbackType === type.type ? "default" : "outline"}
                        size="sm"
                        onClick={() => setFeedbackType(type.type)}
                        className="justify-start"
                      >
                        {type.icon}
                        <span className="ml-2 text-xs">{type.label}</span>
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Rating for rating type */}
                {feedbackType === "rating" && (
                  <div>
                    <label className="text-sm font-medium mb-2 block">How would you rate your experience?</label>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Button key={star} variant="ghost" size="sm" onClick={() => setRating(star)} className="p-1">
                          <Star
                            className={`h-5 w-5 ${star <= rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground"}`}
                          />
                        </Button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Message */}
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    {feedbackType === "bug"
                      ? "Describe the bug"
                      : feedbackType === "feature"
                        ? "Describe your feature idea"
                        : "Your message"}
                    {feedbackType !== "rating" && <span className="text-red-500">*</span>}
                  </label>
                  <Textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      feedbackType === "bug"
                        ? "What happened? What did you expect to happen?"
                        : feedbackType === "feature"
                          ? "What feature would you like to see?"
                          : "Tell us what you think..."
                    }
                    rows={3}
                  />
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="flex items-center justify-center mb-4">
                  <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                    <ThumbsUp className="h-6 w-6 text-green-600 dark:text-green-400" />
                  </div>
                </div>
                <h3 className="font-medium mb-2">Thank you for your feedback!</h3>
                <p className="text-sm text-muted-foreground">Your input helps us make the app better for everyone.</p>
              </div>
            )}

            {!isSubmitted && (
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={
                    isSubmitting ||
                    (!message.trim() && feedbackType !== "rating") ||
                    (feedbackType === "rating" && rating === 0)
                  }
                >
                  {isSubmitting ? (
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      Sending...
                    </div>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Send Feedback
                    </>
                  )}
                </Button>
              </DialogFooter>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </>
  )
}
