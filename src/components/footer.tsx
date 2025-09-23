import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { MountainIcon, Phone, MessageCircle, Mail, Heart, Instagram, Facebook, Twitter } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gradient-to-b from-blue-900 to-blue-950 text-white rounded-t-2xl">
      <div className="container mx-auto px-6 py-12">
        <div className="flex flex-col items-center text-center space-y-8">
          
          <Link href="#" className="flex items-center gap-2">
            <div className="bg-orange-400 p-2 rounded-md">
              <MountainIcon className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg block">SANZARI</span>
              <span className="text-xs text-gray-300 tracking-widest">TOURISM - SINCE 1990</span>
            </div>
          </Link>

          <div className="w-full max-w-sm space-y-4">
            <Button className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-6 text-base rounded-xl">
              <Phone className="mr-2 h-5 w-5" />
              Call Now - Get Instant Quote
            </Button>
            <Button variant="outline" className="w-full bg-transparent border-white hover:bg-white hover:text-blue-900 text-white font-bold py-6 text-base rounded-xl">
              <MessageCircle className="mr-2 h-5 w-5" />
              WhatsApp Chat
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-8 text-center w-full max-w-md">
            <div>
              <p className="text-2xl font-bold text-green-400">35+</p>
              <p className="text-gray-300 text-sm">Years</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-400">50K+</p>
              <p className="text-gray-300 text-sm">Travelers</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-400">500+</p>
              <p className="text-gray-300 text-sm">Destinations</p>
            </div>
          </div>
          
          <div className="w-full max-w-sm space-y-4">
            <div className="bg-blue-800/50 p-4 rounded-xl flex items-center space-x-4">
              <div className="bg-green-500 p-3 rounded-lg">
                <Phone className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-300">24/7 Support</p>
                <p className="text-base font-bold">+91 98765 43210</p>
              </div>
            </div>
            <div className="bg-blue-800/50 p-4 rounded-xl flex items-center space-x-4">
              <div className="bg-green-500 p-3 rounded-lg">
                <Mail className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-300">Quick Response</p>
                <p className="text-base font-bold">info@sanzaritourism.com</p>
              </div>
            </div>
          </div>

          <div>
            <p className="text-gray-300 mb-4">Follow Our Journey</p>
            <div className="flex justify-center space-x-4">
              <Link href="#" className="bg-pink-600 p-3 rounded-full">
                <Instagram className="h-6 w-6 text-white" />
              </Link>
              <Link href="#" className="bg-blue-600 p-3 rounded-full">
                <Facebook className="h-6 w-6 text-white" />
              </Link>
              <Link href="#" className="bg-sky-500 p-3 rounded-full">
                <Twitter className="h-6 w-6 text-white" />
              </Link>
            </div>
          </div>

          <div className="bg-blue-800/60 inline-flex items-center px-4 py-2 rounded-full">
            <Heart className="h-5 w-5 mr-2 text-pink-500" />
            <span className="text-sm">Trusted by Families Since 1988</span>
          </div>
          
          <div className="border-t border-gray-700 w-full my-8"></div>

          <p className="text-xs text-gray-400">
            © 2024 Sanzari Tourism. Making Dreams Come True.
          </p>
        </div>
      </div>
    </footer>
  );
}
