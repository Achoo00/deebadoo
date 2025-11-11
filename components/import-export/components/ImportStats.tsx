import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';

interface StatItem {
  label: string;
  value: number | string;
  icon?: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'info';
}

interface ImportStatsProps {
  stats: {
    habitsToImport: number;
    completionsToImport: number;
    categoriesCount: number;
    tagsCount: number;
    conflicts?: {
      categories: number;
      tags: number;
      habits: number;
    };
  };
}

export function ImportStats({ stats }: ImportStatsProps) {
  const statItems: StatItem[] = [
    {
      label: 'Habits',
      value: stats.habitsToImport,
      icon: <CheckCircle2 className="h-4 w-4 text-green-500" />,
      variant: 'success',
    },
    {
      label: 'Completions',
      value: stats.completionsToImport,
      icon: <CheckCircle2 className="h-4 w-4 text-green-500" />,
      variant: 'success',
    },
    {
      label: 'Categories',
      value: stats.categoriesCount,
      icon: stats.conflicts?.categories ? (
        <AlertTriangle className="h-4 w-4 text-amber-500" />
      ) : (
        <CheckCircle2 className="h-4 w-4 text-green-500" />
      ),
      variant: stats.conflicts?.categories ? 'warning' : 'success',
    },
    {
      label: 'Tags',
      value: stats.tagsCount,
      icon: stats.conflicts?.tags ? (
        <AlertTriangle className="h-4 w-4 text-amber-500" />
      ) : (
        <CheckCircle2 className="h-4 w-4 text-green-500" />
      ),
      variant: stats.conflicts?.tags ? 'warning' : 'success',
    },
  ];

  if (stats.conflicts) {
    statItems.push(
      {
        label: 'Category Conflicts',
        value: stats.conflicts.categories,
        icon: <AlertTriangle className="h-4 w-4 text-amber-500" />,
        variant: 'warning',
      },
      {
        label: 'Tag Conflicts',
        value: stats.conflicts.tags,
        icon: <AlertTriangle className="h-4 w-4 text-amber-500" />,
        variant: 'warning',
      },
      {
        label: 'Habit Conflicts',
        value: stats.conflicts.habits,
        icon: <AlertTriangle className="h-4 w-4 text-amber-500" />,
        variant: 'warning',
      }
    );
  }

  const getVariantClasses = (variant: string = 'default') => {
    switch (variant) {
      case 'success':
        return 'border-green-100 bg-green-50 text-green-800';
      case 'warning':
        return 'border-amber-100 bg-amber-50 text-amber-800';
      case 'info':
        return 'border-blue-100 bg-blue-50 text-blue-800';
      default:
        return 'border-gray-100 bg-gray-50 text-gray-800';
    }
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">Import Statistics</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {statItems.map((item, index) => (
            <div
              key={index}
              className={`flex items-center space-x-2 rounded-md border p-3 ${getVariantClasses(item.variant)}`}
            >
              {item.icon}
              <div>
                <p className="text-sm font-medium">{item.value}</p>
                <p className="text-xs text-muted-foreground">{item.label}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
