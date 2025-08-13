"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ChevronLeft, ChevronRight, X, Upload, Folder, Settings, BarChart3, Zap, Target } from "lucide-react"

interface TutorialStep {
  title: string
  description: string
  icon: React.ReactNode
  content: React.ReactNode
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: "Welcome to Habit Analytics",
    description: "Your comprehensive habit tracking and gamification platform",
    icon: <Target className="h-6 w-6" />,
    content: (
      <div className="space-y-4">
        <p>Transform your habits into an engaging RPG-like experience with:</p>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2">
            <Badge variant="secondary" className="w-6 h-6 rounded-full flex items-center justify-center text-xs">
              ✓
            </Badge>
            XP and leveling system across categories
          </li>
          <li className="flex items-center gap-2">
            <Badge variant="secondary" className="w-6 h-6 rounded-full flex items-center justify-center text-xs">
              ✓
            </Badge>
            Advanced analytics and trend tracking
          </li>
          <li className="flex items-center gap-2">
            <Badge variant="secondary" className="w-6 h-6 rounded-full flex items-center justify-center text-xs">
              ✓
            </Badge>
            Smart insights and recommendations
          </li>
        </ul>
      </div>
    ),
  },
  {
    title: "Upload Your Data",
    description: "Start by importing your habit tracking data",
    icon: <Upload className="h-6 w-6" />,
    content: (
      <div className="space-y-4">
        <p>Upload a JSON file with your habit data in this format:</p>
        <pre className="bg-muted p-3 rounded text-xs overflow-x-auto">
          {`{
  "habitData": {
    "2025-01-15": ["Workout", "Read", "Meditate"],
    "2025-01-14": ["Workout", "Skincare"],
    "2025-01-13": ["Read", "Meditate", "Piano"]
  }
}`}
        </pre>
        <p className="text-sm text-muted-foreground">
          Each date should be in YYYY-MM-DD format with an array of completed habits.
        </p>
      </div>
    ),
  },
  {
    title: "Organize with Categories",
    description: "Group your habits into meaningful categories",
    icon: <Folder className="h-6 w-6" />,
    content: (
      <div className="space-y-4">
        <p>We provide 7 default categories:</p>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="flex items-center gap-2">
            <span>💪</span> Health & Fitness
          </div>
          <div className="flex items-center gap-2">
            <span>📚</span> Learning & Growth
          </div>
          <div className="flex items-center gap-2">
            <span>🧘</span> Mindfulness & Mental Health
          </div>
          <div className="flex items-center gap-2">
            <span>💼</span> Productivity & Work
          </div>
          <div className="flex items-center gap-2">
            <span>👥</span> Relationships & Social
          </div>
          <div className="flex items-center gap-2">
            <span>🎨</span> Creativity & Hobbies
          </div>
          <div className="flex items-center gap-2">
            <span>🌸</span> Self Care
          </div>
        </div>
        <p className="text-sm text-muted-foreground">You can also create custom categories and tags!</p>
      </div>
    ),
  },
  {
    title: "Configure Your Habits",
    description: "Assign categories, tags, and difficulty levels",
    icon: <Settings className="h-6 w-6" />,
    content: (
      <div className="space-y-4">
        <p>For each habit, you can set:</p>
        <ul className="space-y-2 text-sm">
          <li>
            <strong>Categories:</strong> Multiple categories per habit
          </li>
          <li>
            <strong>Primary Category:</strong> Main category for XP attribution
          </li>
          <li>
            <strong>Tags:</strong> Descriptive labels (Morning, Quick, Social, etc.)
          </li>
          <li>
            <strong>Difficulty:</strong> 1-10 scale affecting XP multiplier
          </li>
        </ul>
        <Badge variant="outline" className="text-xs">
          Higher difficulty = More XP per completion!
        </Badge>
      </div>
    ),
  },
  {
    title: "XP & Leveling System",
    description: "Gamify your habits with experience points",
    icon: <Zap className="h-6 w-6" />,
    content: (
      <div className="space-y-4">
        <p>Earn XP based on:</p>
        <ul className="space-y-2 text-sm">
          <li>
            <strong>Base XP:</strong> 10 XP per completion
          </li>
          <li>
            <strong>Difficulty Multiplier:</strong> 0.6x to 1.5x based on difficulty
          </li>
          <li>
            <strong>Streak Bonus:</strong> +10% per day (up to 200%)
          </li>
          <li>
            <strong>Consistency Bonus:</strong> +20% per consistency score (up to 150%)
          </li>
        </ul>
        <p className="text-sm text-muted-foreground">Level up in each category and track your overall progress!</p>
      </div>
    ),
  },
  {
    title: "Analytics & Insights",
    description: "Discover patterns and optimize your habits",
    icon: <BarChart3 className="h-6 w-6" />,
    content: (
      <div className="space-y-4">
        <p>Get insights on:</p>
        <ul className="space-y-2 text-sm">
          <li>📊 Weekly and monthly trends</li>
          <li>📅 Productivity by day of week</li>
          <li>🎯 Expected vs actual performance</li>
          <li>💡 Personalized recommendations</li>
          <li>🔥 Streak tracking and consistency scores</li>
        </ul>
        <Badge variant="secondary" className="text-xs">
          Smart recommendations help you optimize your routine!
        </Badge>
      </div>
    ),
  },
]

interface OnboardingTutorialProps {
  isOpen: boolean
  onClose: () => void
}

export function OnboardingTutorial({ isOpen, onClose }: OnboardingTutorialProps) {
  const [currentStep, setCurrentStep] = useState(0)

  const nextStep = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      setCurrentStep(currentStep + 1)
    }
  }

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleClose = () => {
    setCurrentStep(0)
    onClose()
  }

  const currentTutorialStep = TUTORIAL_STEPS[currentStep]

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {currentTutorialStep.icon}
              <div>
                <DialogTitle>{currentTutorialStep.title}</DialogTitle>
                <DialogDescription>{currentTutorialStep.description}</DialogDescription>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={handleClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="py-4">{currentTutorialStep.content}</div>

        <DialogFooter className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {TUTORIAL_STEPS.map((_, index) => (
              <div
                key={index}
                className={`w-2 h-2 rounded-full ${index === currentStep ? "bg-primary" : "bg-muted"}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">
              {currentStep + 1} of {TUTORIAL_STEPS.length}
            </span>
            <Button variant="outline" onClick={prevStep} disabled={currentStep === 0}>
              <ChevronLeft className="h-4 w-4 mr-1" />
              Previous
            </Button>
            {currentStep === TUTORIAL_STEPS.length - 1 ? (
              <Button onClick={handleClose}>Get Started</Button>
            ) : (
              <Button onClick={nextStep}>
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function useOnboarding() {
  const [showTutorial, setShowTutorial] = useState(false)

  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem("habit-tracker-tutorial-seen")
    if (!hasSeenTutorial) {
      setShowTutorial(true)
    }
  }, [])

  const closeTutorial = () => {
    setShowTutorial(false)
    localStorage.setItem("habit-tracker-tutorial-seen", "true")
  }

  const openTutorial = () => {
    setShowTutorial(true)
  }

  return {
    showTutorial,
    closeTutorial,
    openTutorial,
  }
}
