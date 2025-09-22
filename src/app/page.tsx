'use client';

import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import Header from '@/components/layout/header';
import ProjectSetupTab from '@/components/domain/project-setup-tab';
import DependenciesTab from '@/components/domain/dependencies-tab';
import ComponentsTab from '@/components/domain/components-tab';
import ThemingTab from '@/components/domain/theming-tab';
import NavigationTab from '@/components/domain/navigation-tab';
import FinalStepsTab from '@/components/domain/final-steps-tab';

export default function Home() {
  const [projectName, setProjectName] = useState('MyAwesomeApp');
  const [appDescription, setAppDescription] = useState('');
  const [selectedDependencies, setSelectedDependencies] = useState<string[]>([
    '@react-navigation/native',
    'react-native-screens',
    'react-native-safe-area-context',
  ]);

  const TABS = [
    { value: 'project-setup', label: '1. Project', component: ProjectSetupTab, props: { projectName, setProjectName, appDescription, setAppDescription } },
    { value: 'dependencies', label: '2. Dependencies', component: DependenciesTab, props: { appDescription, selectedDependencies, setSelectedDependencies } },
    { value: 'components', label: '3. Components', component: ComponentsTab, props: {} },
    { value: 'theming', label: '4. Theming', component: ThemingTab, props: {} },
    { value: 'navigation', label: '5. Navigation', component: NavigationTab, props: {} },
    { value: 'final-steps', label: '6. Finish', component: FinalStepsTab, props: { projectName, dependencies: selectedDependencies } },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header />
      <main className="flex-1 container mx-auto py-8 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-2 font-headline tracking-tight">
              Create your React Expo Boilerplate
            </h1>
            <p className="text-muted-foreground">
              Get started with your next mobile app in minutes.
            </p>
          </div>
          
          <Tabs defaultValue="project-setup" className="w-full">
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-6">
              {TABS.map(tab => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
            <Card className="mt-4 border-dashed sm:border-solid shadow-sm">
              <CardContent className="p-2 sm:p-6">
                {TABS.map(tab => (
                  <TabsContent key={tab.value} value={tab.value}>
                    <tab.component {...tab.props} />
                  </TabsContent>
                ))}
              </CardContent>
            </Card>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
