import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function InstructionsSection() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>How to Use</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-semibold mb-2">Expected JSON Format</h3>
            <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
              {`{
  "habitData": {
    "2025-01-15": ["Workout", "Read", "Meditate"],
    "2025-01-14": ["Workout", "Skincare"],
    "2025-01-13": ["Read", "Meditate", "Piano"]
  }
}`}
            </pre>
          </div>
          <div>
            <h3 className="font-semibold mb-2">Statistics Calculated</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <strong>Total Completions:</strong> Count across entire dataset
              </li>
              <li>
                <strong>Weekly Frequency:</strong> Average completions per week
              </li>
              <li>
                <strong>Days Since Last:</strong> Days since most recent completion
              </li>
              <li>
                <strong>This Month:</strong> Completions in current calendar month
              </li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
