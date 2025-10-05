
'use client';

import * as React from 'react';
import AdminHeader from '@/components/admin/admin-header';
import AdminBottomNavigation from '@/components/admin/admin-bottom-navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';

// This component will manage the home page settings.
// For now, it's a placeholder with UI elements.
// In the future, you can connect this to Firestore to save and load the settings.

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  
  // Placeholder state for home page content
  const [heroTitle, setHeroTitle] = React.useState("Discover Incredible <span>India</span>");
  const [heroSubtitle, setHeroSubtitle] = React.useState("with <span>Sanzari</span> Tourism");

  const handleSave = () => {
    setIsLoading(true);
    // In a real scenario, you would save this data to Firestore.
    // For example: await db.collection('settings').doc('homePage').set({ heroTitle, heroSubtitle });
    setTimeout(() => {
        toast({
            title: "Settings Saved!",
            description: "Your home page content has been updated.",
        });
        setIsLoading(false);
    }, 1500);
  };

  return (
    <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Home Page Settings</h1>
           <Button onClick={handleSave} disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
        </div>

        <Card>
            <CardHeader>
                <CardTitle>Hero Section</CardTitle>
                <CardDescription>Update the main heading and subheading on the home page.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="space-y-2">
                    <Label htmlFor="hero-title">Main Title</Label>
                    <Textarea 
                        id="hero-title"
                        value={heroTitle}
                        onChange={(e) => setHeroTitle(e.target.value)}
                        placeholder="e.g., Discover Incredible India"
                    />
                    <p className="text-sm text-muted-foreground">
                        Use `<span>...</span>` tags for the gradient effect. For example: `Discover Incredible <span>India</span>`
                    </p>
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="hero-subtitle">Subtitle</Label>
                    <Textarea 
                        id="hero-subtitle"
                        value={heroSubtitle}
                        onChange={(e) => setHeroSubtitle(e.target.value)}
                        placeholder="e.g., with Sanzari Tourism"
                    />
                     <p className="text-sm text-muted-foreground">
                        Use `<span>...</span>` tags for the colored text effect. For example: `with <span>Sanzari</span> Tourism`
                    </p>
                 </div>
            </CardContent>
        </Card>

         <Card>
            <CardHeader>
                <CardTitle>More sections coming soon...</CardTitle>
                <CardDescription>Functionality to edit other parts of the home page will be added here.</CardDescription>
            </CardHeader>
        </Card>

      </main>
      <AdminBottomNavigation />
    </div>
  );
}
