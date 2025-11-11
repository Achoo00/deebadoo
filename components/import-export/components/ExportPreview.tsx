import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, Calendar, ListChecks, Tag, Folder } from 'lucide-react';

interface ExportPreviewProps {
  stats: {
    habits: number;
    completions: number;
    categories: number;
    tags: number;
    dateRange: {
      start: string;
      end: string;
    };
  };
  onExport: () => void;
  isExporting: boolean;
}

export function ExportPreview({ stats, onExport, isExporting }: ExportPreviewProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const statItems = [
    {
      label: 'Habits',
      value: stats.habits,
      icon: <ListChecks className="h-4 w-4 text-indigo-500" />,
    },
    {
      label: 'Completions',
      value: stats.completions,
      icon: <CheckCircle2 className="h-4 w-4 text-green-500" />,
    },
    {
      label: 'Categories',
      value: stats.categories,
      icon: <Folder className="h-4 w-4 text-amber-500" />,
    },
    {
      label: 'Tags',
      value: stats.tags,
      icon: <Tag className="h-4 w-4 text-blue-500" />,
    },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Export Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 mb-4">
            {statItems.map((item, index) => (
              <div
                key={index}
                className="flex items-center space-x-2 rounded-md border border-gray-100 bg-gray-50 p-3"
              >
                {item.icon}
                <div>
                  <p className="text-sm font-medium">{item.value}</p>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center space-x-2 rounded-md border border-blue-100 bg-blue-50 p-3 text-sm">
            <Calendar className="h-4 w-4 text-blue-500" />
            <div>
              <p className="font-medium">Date Range</p>
              <p className="text-muted-foreground">
                {formatDate(stats.dateRange.start)} - {formatDate(stats.dateRange.end)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <button
          onClick={onExport}
          disabled={isExporting}
          className="inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isExporting ? 'Exporting...' : 'Export Data'}
        </button>
      </div>
    </div>
  );
}
