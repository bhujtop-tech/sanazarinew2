'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface ProjectSetupTabProps {
  projectName: string;
  setProjectName: (name: string) => void;
  appDescription: string;
  setAppDescription: (desc: string) => void;
}

export default function ProjectSetupTab({
  projectName,
  setProjectName,
  appDescription,
  setAppDescription,
}: ProjectSetupTabProps) {
  return (
    <div>
      <h2 className="text-2xl font-semibold mb-1">Project Details</h2>
      <p className="text-muted-foreground mb-6">Start by giving your project a name and a brief description.</p>
      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="project-name">Project Name</Label>
          <Input
            id="project-name"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="e.g., MyAwesomeApp"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="app-description">App Description</Label>
          <Textarea
            id="app-description"
            value={appDescription}
            onChange={(e) => setAppDescription(e.target.value)}
            placeholder="e.g., A social media app for pet lovers that allows sharing photos and organizing playdates."
            rows={4}
          />
          <p className="text-sm text-muted-foreground">
            This will be used by our AI to suggest relevant dependencies for your project.
          </p>
        </div>
      </div>
    </div>
  );
}
