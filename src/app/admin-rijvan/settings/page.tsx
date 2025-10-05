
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
import { getHomePageSettings, updateHomePageSettings, HomePageSettings } from '@/lib/firebase/settings';
import { Skeleton } from '@/components/ui/skeleton';

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = React.useState(false);
  const [isFetching, setIsFetching] = React.useState(true);
  const [settings, setSettings] = React.useState<Partial<HomePageSettings>>({});

  React.useEffect(() => {
    async function fetchSettings() {
      try {
        const fetchedSettings = await getHomePageSettings();
        if (fetchedSettings) {
          setSettings(fetchedSettings);
        }
      } catch (error) {
        console.error(error);
        toast({
          title: "Error fetching settings",
          description: "Could not load current settings from the database.",
          variant: "destructive",
        });
      } finally {
        setIsFetching(false);
      }
    }
    fetchSettings();
  }, [toast]);
  

  const handleInputChange = (section: keyof HomePageSettings, field: string, value: string) => {
    setSettings(prev => ({
        ...prev,
        [section]: {
            ...(prev[section] as object),
            [field]: value,
        },
    }));
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      await updateHomePageSettings(settings as HomePageSettings);
      toast({
        title: "Settings Saved!",
        description: "Your home page content has been updated.",
      });
    } catch (error) {
       toast({
        title: "Error Saving Settings",
        description: "Could not save settings to the database.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  if (isFetching) {
    return (
        <div className="flex flex-col min-h-screen bg-muted/40 pb-24">
            <AdminHeader />
            <main className="flex-1 p-4 md:p-6 space-y-6">
                <div className="flex items-center justify-between">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-10 w-24" />
                </div>
                <Skeleton className="h-96 w-full" />
                <Skeleton className="h-96 w-full" />
                <Skeleton className="h-96 w-full" />
            </main>
             <AdminBottomNavigation />
        </div>
    );
  }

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
                <CardDescription>Update the main heading, subheading, and paragraph on the home page.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="space-y-2">
                    <Label htmlFor="hero-badge">Badge Text</Label>
                    <Input 
                        id="hero-badge"
                        value={settings.hero?.badgeText || ''}
                        onChange={(e) => handleInputChange('hero', 'badgeText', e.target.value)}
                        placeholder="e.g., 🥇 ⭐ INDIA'S #1..."
                    />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="hero-title-normal">Title (Normal Part)</Label>
                        <Input 
                            id="hero-title-normal"
                            value={settings.hero?.title || ''}
                            onChange={(e) => handleInputChange('hero', 'title', e.target.value)}
                            placeholder="e.g., Discover Incredible"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="hero-title-gradient">Title (Gradient Part)</Label>
                        <Input 
                            id="hero-title-gradient"
                            value={settings.hero?.titleGradient || ''}
                            onChange={(e) => handleInputChange('hero', 'titleGradient', e.target.value)}
                            placeholder="e.g., India"
                        />
                    </div>
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="hero-subtitle-normal">Subtitle (Normal Part)</Label>
                        <Input 
                            id="hero-subtitle-normal"
                            value={settings.hero?.subtitle || ''}
                            onChange={(e) => handleInputChange('hero', 'subtitle', e.target.value)}
                            placeholder="e.g., with"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="hero-subtitle-color">Subtitle (Colored Part)</Label>
                        <Input 
                            id="hero-subtitle-color"
                            value={settings.hero?.subtitleColor || ''}
                            onChange={(e) => handleInputChange('hero', 'subtitleColor', e.target.value)}
                            placeholder="e.g., Sanzari"
                        />
                    </div>
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="hero-paragraph">Introductory Paragraph</Label>
                    <Textarea 
                        id="hero-paragraph"
                        value={settings.hero?.paragraph || ''}
                        onChange={(e) => handleInputChange('hero', 'paragraph', e.target.value)}
                        placeholder="e.g., Experience luxury travel..."
                        rows={4}
                    />
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="hero-button">WhatsApp Button Text</Label>
                    <Input 
                        id="hero-button"
                        value={settings.hero?.buttonText || ''}
                        onChange={(e) => handleInputChange('hero', 'buttonText', e.target.value)}
                        placeholder="e.g., Book Your Tour now"
                    />
                 </div>
            </CardContent>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>Why Choose Us Section</CardTitle>
                <CardDescription>Update the "Why Choose Sanzari?" section content.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="space-y-2">
                    <Label>Section Title</Label>
                    <Input value={settings.whyChooseUs?.title || ''} onChange={(e) => handleInputChange('whyChooseUs', 'title', e.target.value)} />
                 </div>
                 <div className="space-y-2">
                    <Label>Section Subtitle</Label>
                    <Textarea value={settings.whyChooseUs?.subtitle || ''} onChange={(e) => handleInputChange('whyChooseUs', 'subtitle', e.target.value)} />
                 </div>
                 <div className="space-y-2 pt-2">
                    <h4 className="font-semibold text-sm">Features</h4>
                    <div className="grid grid-cols-2 gap-4 border p-4 rounded-md">
                        <div className="space-y-2">
                          <Label>Feature 1: Title</Label>
                          <Input value={settings.whyChooseUs?.feature1Title || ''} onChange={(e) => handleInputChange('whyChooseUs', 'feature1Title', e.target.value)} />
                          <Label>Feature 1: Description</Label>
                          <Input value={settings.whyChooseUs?.feature1Desc || ''} onChange={(e) => handleInputChange('whyChooseUs', 'feature1Desc', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label>Feature 2: Title</Label>
                          <Input value={settings.whyChooseUs?.feature2Title || ''} onChange={(e) => handleInputChange('whyChooseUs', 'feature2Title', e.target.value)} />
                          <Label>Feature 2: Description</Label>
                          <Input value={settings.whyChooseUs?.feature2Desc || ''} onChange={(e) => handleInputChange('whyChooseUs', 'feature2Desc', e.target.value)} />
                        </div>
                         <div className="space-y-2 col-span-2">
                           <Label>Feature 3: Title</Label>
                           <Input value={settings.whyChooseUs?.feature3Title || ''} onChange={(e) => handleInputChange('whyChooseUs', 'feature3Title', e.target.value)} />
                           <Label>Feature 3: Description</Label>
                           <Input value={settings.whyChooseUs?.feature3Desc || ''} onChange={(e) => handleInputChange('whyChooseUs', 'feature3Desc', e.target.value)} />
                        </div>
                    </div>
                 </div>
            </CardContent>
        </Card>


        <Card>
            <CardHeader>
                <CardTitle>Footer Section</CardTitle>
                <CardDescription>Update the content displayed in the website footer.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div>
                  <h4 className="font-semibold mb-2">Statistics</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="space-y-2">
                          <Label>Years</Label>
                          <Input value={settings.footer?.years || ''} onChange={(e) => handleInputChange('footer', 'years', e.target.value)} />
                      </div>
                      <div className="space-y-2">
                          <Label>Travelers</Label>
                          <Input value={settings.footer?.travelers || ''} onChange={(e) => handleInputChange('footer', 'travelers', e.target.value)} />
                      </div>
                      <div className="space-y-2">
                          <Label>Destinations</Label>
                          <Input value={settings.footer?.destinations || ''} onChange={(e) => handleInputChange('footer', 'destinations', e.target.value)} />
                      </div>
                  </div>
                </div>
                 <div>
                  <h4 className="font-semibold mb-2">Call to Action Text</h4>
                  <div className="space-y-4">
                      <div className="space-y-2">
                          <Label>CTA Title</Label>
                          <Input value={settings.footer?.ctaTitle || ''} onChange={(e) => handleInputChange('footer', 'ctaTitle', e.target.value)} />
                      </div>
                       <div className="space-y-2">
                          <Label>CTA Subtitle 1</Label>
                          <Input value={settings.footer?.ctaSubtitle1 || ''} onChange={(e) => handleInputChange('footer', 'ctaSubtitle1', e.target.value)} />
                      </div>
                       <div className="space-y-2">
                          <Label>CTA Subtitle 2</Label>
                          <Input value={settings.footer?.ctaSubtitle2 || ''} onChange={(e) => handleInputChange('footer', 'ctaSubtitle2', e.target.value)} />
                      </div>
                  </div>
                </div>
                 <div>
                  <h4 className="font-semibold mb-2">Contact Options</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                          <Label>Button Text</Label>
                          <Input value={settings.footer?.buttonText || ''} onChange={(e) => handleInputChange('footer', 'buttonText', e.target.value)} />
                      </div>
                      <div className="space-y-2">
                          <Label>Email Address</Label>
                          <Input value={settings.footer?.email || ''} onChange={(e) => handleInputChange('footer', 'email', e.target.value)} />
                      </div>
                  </div>
                </div>
                 <div>
                  <h4 className="font-semibold mb-2">Copyright</h4>
                  <div className="space-y-2">
                      <Label>Copyright Text</Label>
                      <Textarea value={settings.footer?.copyright || ''} onChange={(e) => handleInputChange('footer', 'copyright', e.target.value)} />
                  </div>
                </div>
            </CardContent>
        </Card>

      </main>
      <AdminBottomNavigation />
    </div>
  );
}
