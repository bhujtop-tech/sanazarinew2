'use client';

import { useState, useTransition } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { getSuggestedDependencies } from '@/app/actions';
import { Bot, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface DependenciesTabProps {
  appDescription: string;
  selectedDependencies: string[];
  setSelectedDependencies: (deps: string[] | ((prev: string[]) => string[])) => void;
}

const popularDependencies = [
  { name: '@react-navigation/native-stack', description: 'Stack navigator for React Navigation.' },
  { name: 'expo-router', description: 'File-based routing for React Native + Web.' },
  { name: 'zustand', description: 'Small, fast and scalable state-management.' },
  { name: 'nativewind', description: 'Use Tailwind CSS with React Native.' },
  { name: 'react-native-svg', description: 'SVG support for React Native.' },
  { name: 'react-native-reanimated', description: 'More powerful and performant animations.' },
];

export default function DependenciesTab({ appDescription, selectedDependencies, setSelectedDependencies }: DependenciesTabProps) {
  const [isPending, startTransition] = useTransition();
  const [suggested, setSuggested] = useState<string[]>([]);
  const { toast } = useToast();

  const handleSuggestDependencies = () => {
    startTransition(async () => {
      const result = await getSuggestedDependencies(appDescription);
      if (result.error) {
        toast({ title: "Couldn't suggest dependencies", description: result.error, variant: 'destructive' });
        return;
      }

      if (result && result.suggestedDependencies) {
        const deps = result.suggestedDependencies.split(',').map(d => d.trim()).filter(Boolean);
        setSuggested(deps);
        toast({ title: 'AI suggestions are ready!' });
      } else {
        toast({ title: 'No suggestions found', description: 'Try writing a more detailed app description.', variant: 'destructive' });
      }
    });
  };

  const handleDependencyToggle = (dependency: string) => {
    setSelectedDependencies(prev =>
      prev.includes(dependency)
        ? prev.filter(d => d !== dependency)
        : [...prev, dependency]
    );
  };

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-1">Select Dependencies</h2>
      <p className="text-muted-foreground mb-6">Choose essential libraries for your project. We can suggest some based on your app description.</p>

      <div className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bot className="h-5 w-5" />
              AI-Powered Suggestions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">Based on your app description, we think these might be useful.</p>
            <Button onClick={handleSuggestDependencies} disabled={isPending || !appDescription}>
              {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4" />}
              {isPending ? 'Analyzing...' : 'Suggest with AI'}
            </Button>
            {!appDescription && <p className="text-xs text-muted-foreground mt-2">Please provide an app description in the 'Project' tab first.</p>}
            
            {suggested.length > 0 && (
              <div className="mt-6">
                <h4 className="font-medium mb-4">Suggestions:</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {suggested.map(dep => (
                    <div key={dep} className="flex items-center space-x-2">
                      <Checkbox id={`suggested-${dep}`} checked={selectedDependencies.includes(dep)} onCheckedChange={() => handleDependencyToggle(dep)} />
                      <Label htmlFor={`suggested-${dep}`} className="font-mono text-sm">{dep}</Label>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Popular Libraries</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {popularDependencies.map(dep => (
              <div key={dep.name} className="flex items-start space-x-3">
                <Checkbox id={dep.name} checked={selectedDependencies.includes(dep.name)} onCheckedChange={() => handleDependencyToggle(dep.name)} />
                <div className="grid gap-1.5 leading-none">
                  <Label htmlFor={dep.name} className="font-medium font-mono text-sm">
                    {dep.name}
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    {dep.description}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
