import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon } from "lucide-react"

interface DateNavigatorProps {
    selectedDate: Date
    activeButton: string
    showCalendar: boolean
    setSelectedDate: (date: Date) => void
    setActiveButton: (button: string) => void
    setShowCalendar: (show: boolean) => void
    formatDateLabel: (date: Date) => string
}

export function DateNavigator({
    selectedDate,
    activeButton,
    showCalendar,
    setSelectedDate,
    setActiveButton,
    setShowCalendar,
    formatDateLabel,
}: DateNavigatorProps) {
    const handleDateSelect = (type: "today" | "yesterday" | "custom", date?: Date) => {
        setActiveButton(type)
        if (type === "today") {
            setSelectedDate(new Date())
        } else if (type === "yesterday") {
            const yesterday = new Date()
            yesterday.setDate(yesterday.getDate() - 1)
            setSelectedDate(yesterday)
        } else if (date) {
            setSelectedDate(date)
            setShowCalendar(false)
        }
    }

    return (
        <div className="flex gap-2 mb-6 flex-wrap">
            <Button
                variant={activeButton === "today" ? "default" : "outline"}
                onClick={() => handleDateSelect("today")}
                className="futuristic-font"
            >
                Today
            </Button>
            <Button
                variant={activeButton === "yesterday" ? "default" : "outline"}
                onClick={() => handleDateSelect("yesterday")}
                className="futuristic-font"
            >
                Yesterday
            </Button>
            <Popover open={showCalendar} onOpenChange={setShowCalendar}>
                <PopoverTrigger asChild>
                    <Button
                        variant={activeButton === "custom" ? "default" : "outline"}
                        className="futuristic-font"
                    >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {activeButton === "custom" ? formatDateLabel(selectedDate) : "Custom Date"}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={(date) => date && handleDateSelect("custom", date)}
                        initialFocus
                    />
                </PopoverContent>
            </Popover>
        </div>
    )
}
