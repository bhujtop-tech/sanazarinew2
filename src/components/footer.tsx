
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Phone, MessageCircle, Mail, Heart, Instagram, Facebook, Youtube, Star, Download, Loader2 } from 'lucide-react';
import Image from 'next/image';
import InstallButton from './install-button';
import { logAnalyticsEvent } from '@/lib/analytics';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import CustomPackageForm from './custom-package-form';
import { getHomePageSettings, HomePageSettings } from '@/lib/firebase/settings';
import { Skeleton } from './ui/skeleton';


export default function Footer() {
  const [settings, setSettings] = useState<HomePageSettings['footer'] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchSettings() {
      const fetchedSettings = await getHomePageSettings();
      if (fetchedSettings) {
        setSettings(fetchedSettings.footer);
      }
      setIsLoading(false);
    }
    fetchSettings();
  }, []);

  return (
    <footer className="bg-gradient-to-b from-blue-900 to-blue-950 text-white rounded-t-2xl">
      <div className="container mx-auto px-6 py-12">
        <div className="flex flex-col items-center text-center space-y-8">
          
          <div className="relative overflow-hidden rounded-lg">
            <Link href="#" className="flex items-center gap-2 transition-transform duration-300 hover:scale-110">
              <Image
                src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgb2hsMMGFAbVujgXcuCG5g_d_Wq59OlGyYEJp3FrfG0_6nonogUTn5IplpkCW6rv3r402TTO_Vu7HkH2n-B945vBb9YWT87FS4zVWJLwL06JOWjz2HKwkDUbfX6QnTsPxynQh5UzpNpxRWp4ULFV13OkD8RrNxJWdSWkMwzMLag4oI1GK7Fxr3oCd6lSU/s615/1000294286.png"
                alt="Sanzari Logo"
                width={160}
                height={36}
                className="object-contain brightness-0 invert"
              />
            </Link>
            <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
          </div>
          
          {isLoading ? (
            <div className="w-full max-w-md text-center space-y-3">
              <Skeleton className="h-7 w-32 mx-auto" />
              <div className="grid grid-cols-3 gap-8 py-4">
                <div><Skeleton className="h-7 w-12 mx-auto" /><Skeleton className="h-5 w-10 mx-auto mt-1" /></div>
                <div><Skeleton className="h-7 w-12 mx-auto" /><Skeleton className="h-5 w-10 mx-auto mt-1" /></div>
                <div><Skeleton className="h-7 w-12 mx-auto" /><Skeleton className="h-5 w-14 mx-auto mt-1" /></div>
              </div>
              <Skeleton className="h-9 w-64 mx-auto" />
              <Skeleton className="h-6 w-52 mx-auto" />
              <Skeleton className="h-6 w-48 mx-auto" />
            </div>
          ) : settings ? (
            <>
              <div className="text-center space-y-3">
                <div className="flex items-center justify-center gap-2 text-yellow-400">
                  <Star className="w-5 h-5 fill-current" />
                  <p className="font-bold text-lg">5.0 Rating</p>
                </div>
                <div className="grid grid-cols-3 gap-8 text-center w-full max-w-md mt-4">
                  <div>
                    <p className="text-2xl font-bold text-green-400">{settings.years}</p>
                    <p className="text-gray-300 text-sm">Years</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-green-400">{settings.travelers}</p>
                    <p className="text-gray-300 text-sm">Travelers</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-green-400">{settings.destinations}</p>
                    <p className="text-gray-300 text-sm">Destinations</p>
                  </div>
                </div>
                <h3 className="text-2xl font-bold tracking-tight pt-4">{settings.ctaTitle}</h3>
                <p className="text-gray-300 max-w-xs mx-auto">{settings.ctaSubtitle1}</p>
                <p className="text-gray-300 max-w-xs mx-auto">{settings.ctaSubtitle2}</p>
              </div>

              <div className="w-full max-w-sm space-y-4">
                <Dialog>
                    <DialogTrigger asChild>
                        <Button variant="outline" className="w-full bg-transparent border-white hover:bg-white hover:text-blue-900 text-white font-bold py-6 text-base rounded-xl"
                          onClick={() => logAnalyticsEvent('contact_whatsapp_footer')}>
                          <MessageCircle className="mr-2 h-5 w-5" />
                          {settings.buttonText}
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md w-[90%] max-h-[90vh] overflow-y-auto rounded-2xl p-0">
                        <div className="p-6">
                            <DialogHeader>
                                <DialogTitle>Request a Custom Tour</DialogTitle>
                                <DialogDescription>Fill in your details below and our team will contact you on WhatsApp with a personalized quote.</DialogDescription>
                            </DialogHeader>
                            <CustomPackageForm />
                        </div>
                      </DialogContent>
                </Dialog>
              </div>
              
              <div className="w-full max-w-sm space-y-4">
                <a href={`mailto:${settings.email}`} onClick={() => logAnalyticsEvent('contact_email_footer')}>
                  <div className="bg-blue-800/50 p-4 rounded-xl flex items-center space-x-4">
                    <div className="bg-green-500 p-3 rounded-lg">
                      <Mail className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-300">Quick Response</p>
                      <p className="text-base font-bold">{settings.email}</p>
                    </div>
                  </div>
                </a>
              </div>
            </>
          ) : null}

          <div>
             <div className="my-6">
                <InstallButton variant="footer" />
             </div>
            <p className="text-gray-300 mb-4">Follow Our Journey</p>
            <div className="flex justify-center space-x-4">
              <Link href="https://www.instagram.com/rizvan_khalifa" className="bg-pink-600 p-3 rounded-full" onClick={() => logAnalyticsEvent('social_instagram_footer')}>
                <Instagram className="h-6 w-6 text-white" />
              </Link>
              <Link href="#" className="bg-blue-600 p-3 rounded-full" onClick={() => logAnalyticsEvent('social_facebook_footer')}>
                <Facebook className="h-6 w-6 text-white" />
              </Link>
              <Link href="https://www.youtube.com/@RizwanKhalifavlog" className="bg-red-600 p-3 rounded-full" onClick={() => logAnalyticsEvent('social_youtube_footer')}>
                <Youtube className="h-6 w-6 text-white" />
              </Link>
            </div>
          </div>

          <div className="bg-blue-800/60 inline-flex items-center px-4 py-2 rounded-full">
            <Heart className="h-5 w-5 mr-2 text-pink-500" />
            <span className="text-sm">Trusted by Families Since 1990</span>
          </div>
          
          <div className="border-t border-gray-700 w-full my-8"></div>

          {isLoading ? <Skeleton className="h-5 w-80" /> : (
            <p className="text-xs text-gray-400">
                {settings?.copyright}
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
