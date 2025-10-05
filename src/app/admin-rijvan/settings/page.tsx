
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
  
  // --- Hero Section State ---
  const [heroBadgeText, setHeroBadgeText] = React.useState("🥇 ⭐ INDIA'S #1 PREMIUM TOUR OPERATOR ⭐");
  const [heroTitle, setHeroTitle] = React.useState("Discover Incredible <span>India</span>");
  const [heroSubtitle, setHeroSubtitle] = React.useState("with <span>Sanzari</span> Tourism");
  const [heroParagraph, setHeroParagraph] = React.useState("Experience luxury travel with India's most trusted tour operator. Premium accommodations, expert guides, and memories that last a lifetime.");
  const [heroButtonText, setHeroButtonText] = React.useState("Book Your Tour now");

  // --- Why Choose Us Section State ---
  const [wcuTitle, setWcuTitle] = React.useState("Why Choose Sanzari?");
  const [wcuSubtitle, setWcuSubtitle] = React.useState("India's #1 premium tour operator, trusted by families since 1990.");
  const [wcuFeature1Title, setWcuFeature1Title] = React.useState("35+ Years");
  const [wcuFeature1Desc, setWcuFeature1Desc] = React.useState("Of Experience");
  const [wcuFeature2Title, setWcuFeature2Title] = React.useState("50K+ Happy");
  const [wcuFeature2Desc, setWcuFeature2Desc] = React.useState("Travelers");
  const [wcuFeature3Title, setWcuFeature3Title] = React.useState("500+");
  const [wcuFeature3Desc, setWcuFeature3Desc] = React.useState("Destinations");

  // --- Footer Section State ---
  const [footerYears, setFooterYears] = React.useState("35+");
  const [footerTravelers, setFooterTravelers] = React.useState("50K+");
  const [footerDestinations, setFooterDestinations] = React.useState("500+");
  const [footerCtaTitle, setFooterCtaTitle] = React.useState("Ready for Your Dream Trip?");
  const [footerCtaSubtitle1, setFooterCtaSubtitle1] = React.useState("Join 50,000+ happy travelers.");
  const [footerCtaSubtitle2, setFooterCtaSubtitle2] = React.useState("Get instant quotes!");
  const [footerButtonText, setFooterButtonText] = React.useState("WhatsApp Chat");
  const [footerEmail, setFooterEmail] = React.useState("info@sanzaritourism.com");
  const [footerCopyright, setFooterCopyright] = React.useState("© since 1990 Sanzari Tourism. Making Dreams Come True.");


  const handleSave = () => {
    setIsLoading(true);
    // In a real scenario, you would save this data to Firestore.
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
                <CardDescription>Update the main heading, subheading, and paragraph on the home page.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 <div className="space-y-2">
                    <Label htmlFor="hero-badge">Badge Text</Label>
                    <Input 
                        id="hero-badge"
                        value={heroBadgeText}
                        onChange={(e) => setHeroBadgeText(e.target.value)}
                        placeholder="e.g., 🥇 ⭐ INDIA'S #1..."
                    />
                 </div>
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
                 <div className="space-y-2">
                    <Label htmlFor="hero-paragraph">Introductory Paragraph</Label>
                    <Textarea 
                        id="hero-paragraph"
                        value={heroParagraph}
                        onChange={(e) => setHeroParagraph(e.target.value)}
                        placeholder="e.g., Experience luxury travel..."
                        rows={4}
                    />
                 </div>
                 <div className="space-y-2">
                    <Label htmlFor="hero-button">WhatsApp Button Text</Label>
                    <Input 
                        id="hero-button"
                        value={heroButtonText}
                        onChange={(e) => setHeroButtonText(e.target.value)}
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
                    <Input value={wcuTitle} onChange={(e) => setWcuTitle(e.target.value)} />
                 </div>
                 <div className="space-y-2">
                    <Label>Section Subtitle</Label>
                    <Textarea value={wcuSubtitle} onChange={(e) => setWcuSubtitle(e.target.value)} />
                 </div>
                 <div className="space-y-2 pt-2">
                    <h4 className="font-semibold text-sm">Features</h4>
                    <div className="grid grid-cols-2 gap-4 border p-4 rounded-md">
                        <div className="space-y-2">
                          <Label>Feature 1: Title</Label>
                          <Input value={wcuFeature1Title} onChange={(e) => setWcuFeature1Title(e.target.value)} />
                          <Label>Feature 1: Description</Label>
                          <Input value={wcuFeature1Desc} onChange={(e) => setWcuFeature1Desc(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                          <Label>Feature 2: Title</Label>
                          <Input value={wcuFeature2Title} onChange={(e) => setWcuFeature2Title(e.target.value)} />
                          <Label>Feature 2: Description</Label>
                          <Input value={wcuFeature2Desc} onChange={(e) => setWcuFeature2Desc(e.target.value)} />
                        </div>
                         <div className="space-y-2 col-span-2">
                           <Label>Feature 3: Title</Label>
                           <Input value={wcuFeature3Title} onChange={(e) => setWcuFeature3Title(e.target.value)} />
                           <Label>Feature 3: Description</Label>
                           <Input value={wcuFeature3Desc} onChange={(e) => setWcuFeature3Desc(e.target.value)} />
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
                          <Input value={footerYears} onChange={(e) => setFooterYears(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                          <Label>Travelers</Label>
                          <Input value={footerTravelers} onChange={(e) => setFooterTravelers(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                          <Label>Destinations</Label>
                          <Input value={footerDestinations} onChange={(e) => setFooterDestinations(e.target.value)} />
                      </div>
                  </div>
                </div>
                 <div>
                  <h4 className="font-semibold mb-2">Call to Action Text</h4>
                  <div className="space-y-4">
                      <div className="space-y-2">
                          <Label>CTA Title</Label>
                          <Input value={footerCtaTitle} onChange={(e) => setFooterCtaTitle(e.target.value)} />
                      </div>
                       <div className="space-y-2">
                          <Label>CTA Subtitle 1</Label>
                          <Input value={footerCtaSubtitle1} onChange={(e) => setFooterCtaSubtitle1(e.target.value)} />
                      </div>
                       <div className="space-y-2">
                          <Label>CTA Subtitle 2</Label>
                          <Input value={footerCtaSubtitle2} onChange={(e) => setFooterCtaSubtitle2(e.target.value)} />
                      </div>
                  </div>
                </div>
                 <div>
                  <h4 className="font-semibold mb-2">Contact Options</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                          <Label>Button Text</Label>
                          <Input value={footerButtonText} onChange={(e) => setFooterButtonText(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                          <Label>Email Address</Label>
                          <Input value={footerEmail} onChange={(e) => setFooterEmail(e.target.value)} />
                      </div>
                  </div>
                </div>
                 <div>
                  <h4 className="font-semibold mb-2">Copyright</h4>
                  <div className="space-y-2">
                      <Label>Copyright Text</Label>
                      <Textarea value={footerCopyright} onChange={(e) => setFooterCopyright(e.target.value)} />
                  </div>
                </div>
            </CardContent>
        </Card>

      </main>
      <AdminBottomNavigation />
    </div>
  );
}

    

    