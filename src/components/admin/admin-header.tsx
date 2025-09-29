
'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';
import Image from 'next/image';
import { ThemeToggle } from '../theme-toggle';

export default function AdminHeader() {
  return (
    <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-sm border-b">
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <div className="flex items-center gap-3">
            <Image
                src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgb2hsMMGFAbVujgXcuCG5g_d_Wq59OlGyYEJp3FrfG0_6nonogUTn5IplpkCW6rv3r402TTO_Vu7HkH2n-B945vBb9YWT87FS4zVWJLwL06JOWjz2HKwkDUbfX6QnTsPxynQh5UzpNpxRWp4ULFV13OkD8RrNxJWdSWkMwzMLag4oI1GK7Fxr3oCd6lSU/s615/1000294286.png"
                alt="Sanzari Logo"
                width={98}
                height={22}
            />
            <span className="font-bold text-sm text-primary bg-primary/10 px-2 py-1 rounded-md">Admin</span>
        </div>

        <div className="flex items-center gap-2">
           <ThemeToggle />
           <Avatar className="h-8 w-8">
              <AvatarImage src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgsO6gOjcslFEFtLtTeqcVmqegXU7MBDFUlSVVXjibIvpg6GFIALdU5eTYBnw5jdJuxJAG753iL6cA0ZuaDsRJqN3rQwqEnqUqaSBuDuIkekZNJjJ0h2J5kQiJML8k5aWn4-LZUsXddFJyNiZNNwUv0liu0Ysiwdo4S-RYV7GJ0gtHSE5J0vYofs223NNU/s1434/1000296855.png" alt="@admin" />
              <AvatarFallback>AR</AvatarFallback>
            </Avatar>
        </div>
      </div>
    </header>
  );
}
