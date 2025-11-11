import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface ExportTabProps {
  onExport: () => Promise<void>;
  isExporting: boolean;
  progress: number;
}

export default function ExportTab({ onExport, isExporting, progress }: ExportTabProps) {

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="h-5 w-5" />
          Export Habit Data
        </CardTitle>
        <CardDescription>
          Download your habit data, categories, and settings as a JSON file
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-4">
          <Button 
            onClick={onExport} 
            className="w-full"
            disabled={isExporting}
          >
            {isExporting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Export Data
              </>
            )}
          </Button>
          
          {isExporting && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Exporting data...</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          )}
        </div>
        
        <p className="text-sm text-muted-foreground">
          This will download a JSON file containing all your habits, categories, and settings.
        </p>
      </CardContent>
    </Card>
  );
}
