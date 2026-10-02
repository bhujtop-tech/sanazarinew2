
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

    <div className="flex flex-col min-h-screen bg-muted/20 pb-20 lg:pb-10">
      <AdminHeader />
      <main className="flex-1 p-4 md:p-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
                <h1 className="text-4xl font-black tracking-tight tracking-tight">Website Editor</h1>
                <p className="text-muted-foreground font-medium">Customize your home page content instantly.</p>
            </div>
            <Button onClick={handleSave} disabled={isLoading} className="h-12 rounded-xl px-8 font-black text-lg shadow-xl shadow-primary/20 bg-primary">
              {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : 'Update Website'}
            </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Card className="rounded-[2.5rem] border-white/10 shadow-xl overflow-hidden">
                <CardHeader className="bg-primary text-primary-content p-8">
                    <CardTitle className="text-2xl font-black">Hero Section</CardTitle>
                    <CardDescription className="text-primary-content/80 font-medium italic">First impression of your website.</CardDescription>
                </CardHeader>
                <CardContent className="p-8 space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="hero-badge" className="text-xs font-black uppercase tracking-widest text-muted-foreground">Badge Text</Label>
                        <Input id="hero-badge" value={settings.hero?.badgeText || ''} onChange={(e) => handleInputChange('hero', 'badgeText', e.target.value)} placeholder="🥇 #1 TOUR OPERATOR..." className="h-12 rounded-xl bg-muted/30 border-none font-bold" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="hero-title-normal" className="text-xs font-black uppercase tracking-widest text-muted-foreground">Title (Normal)</Label>
                            <Input id="hero-title-normal" value={settings.hero?.title || ''} onChange={(e) => handleInputChange('hero', 'title', e.target.value)} className="h-12 rounded-xl bg-muted/30 border-none font-bold" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="hero-title-gradient" className="text-xs font-black uppercase tracking-widest text-muted-foreground">Title (Gradient)</Label>
                            <Input id="hero-title-gradient" value={settings.hero?.titleGradient || ''} onChange={(e) => handleInputChange('hero', 'titleGradient', e.target.value)} className="h-12 rounded-xl bg-muted/30 border-none font-bold" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="hero-paragraph" className="text-xs font-black uppercase tracking-widest text-muted-foreground">Intro Paragraph</Label>
                        <Textarea id="hero-paragraph" value={settings.hero?.paragraph || ''} onChange={(e) => handleInputChange('hero', 'paragraph', e.target.value)} rows={4} className="rounded-xl bg-muted/30 border-none font-medium text-sm leading-relaxed" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="hero-button" className="text-xs font-black uppercase tracking-widest text-muted-foreground">Button Text</Label>
                        <Input id="hero-button" value={settings.hero?.buttonText || ''} onChange={(e) => handleInputChange('hero', 'buttonText', e.target.value)} className="h-12 rounded-xl bg-muted/30 border-none font-bold" />
                    </div>
                </CardContent>
            </Card>
            
            <div className="space-y-8">
                <Card className="rounded-[2.5rem] border-none shadow-xl">
                    <CardHeader className="bg-orange-500 text-white p-8">
                        <CardTitle className="text-2xl font-black">Statistics</CardTitle>
                        <CardDescription className="text-white/80 font-medium">Counter numbers in footer.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-8 grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Years</Label>
                            <Input value={settings.footer?.years || ''} onChange={(e) => handleInputChange('footer', 'years', e.target.value)} className="h-12 rounded-xl bg-muted/30 border-none font-black text-center text-xl" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Travelers</Label>
                            <Input value={settings.footer?.travelers || ''} onChange={(e) => handleInputChange('footer', 'travelers', e.target.value)} className="h-12 rounded-xl bg-muted/30 border-none font-black text-center text-xl" />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Destinations</Label>
                            <Input value={settings.footer?.destinations || ''} onChange={(e) => handleInputChange('footer', 'destinations', e.target.value)} className="h-12 rounded-xl bg-muted/30 border-none font-black text-center text-xl" />
                        </div>
                    </CardContent>
                </Card>

                <Card className="rounded-[2.5rem] border-none shadow-xl">
                    <CardHeader className="bg-green-600 text-white p-8">
                        <CardTitle className="text-2xl font-black">Quick CTA</CardTitle>
                        <CardDescription className="text-white/80 font-medium">Website contact section.</CardDescription>
                    </CardHeader>
                    <CardContent className="p-8 space-y-4">
                        <div className="space-y-2">
                            <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">CTA Title</Label>
                            <Input value={settings.footer?.ctaTitle || ''} onChange={(e) => handleInputChange('footer', 'ctaTitle', e.target.value)} className="h-12 rounded-xl bg-muted/30 border-none font-bold" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Email</Label>
                                <Input value={settings.footer?.email || ''} onChange={(e) => handleInputChange('footer', 'email', e.target.value)} className="h-12 rounded-xl bg-muted/30 border-none font-bold" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Copyright Year</Label>
                                <Input value={settings.footer?.copyright || ''} onChange={(e) => handleInputChange('footer', 'copyright', e.target.value)} className="h-12 rounded-xl bg-muted/30 border-none font-bold" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>

      </main>
      <AdminBottomNavigation />
    </div>
  );
}
