import React from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Info, AlertTriangle } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

type ImportMode = 'merge' | 'replace';

interface ImportModeSelectorProps {
  mode: ImportMode;
  onModeChange: (mode: ImportMode) => void;
  className?: string;
}

export function ImportModeSelector({ mode, onModeChange, className = '' }: ImportModeSelectorProps) {
  const modes = [
    {
      id: 'merge',
      title: 'Merge with existing data',
      description: 'Add new data while keeping your existing habits and completions.',
      tooltip: 'This will add new habits and completions without removing any existing data.',
    },
    {
      id: 'replace',
      title: 'Replace all data',
      description: 'Replace all existing habits and completions with the imported data.',
      tooltip: 'Warning: This will permanently delete all your current data and replace it with the imported data.',
    },
  ] as const;

  return (
    <div className={className}>
      <h3 className="mb-4 text-sm font-medium">Import Mode</h3>
      <RadioGroup
        value={mode}
        onValueChange={(value) => onModeChange(value as ImportMode)}
        className="space-y-4"
      >
        {modes.map((modeItem) => (
          <Card key={modeItem.id} className="border-2">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <RadioGroupItem value={modeItem.id} id={modeItem.id} />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor={modeItem.id}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      {modeItem.title}
                    </Label>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button type="button" className="text-muted-foreground hover:text-foreground transition-colors">
                            <Info className="h-4 w-4" />
                            <span className="sr-only">More info</span>
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="right" className="max-w-xs">
                          <p>{modeItem.tooltip}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{modeItem.description}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </RadioGroup>
      {mode === 'replace' && (
        <div className="mt-4 rounded-md bg-amber-50 p-4 text-amber-800">
          <div className="flex">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <div className="ml-3">
              <h3 className="text-sm font-medium">Warning: Data Replacement</h3>
              <div className="mt-2 text-sm">
                <p>This action cannot be undone. All your current habits, completions, and settings will be permanently deleted and replaced with the imported data.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
