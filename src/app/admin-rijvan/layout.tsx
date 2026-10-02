
'use client';

import * as React from 'react';
import Image from 'next/image';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { usePathname } from 'next/navigation';
import { ShieldCheck, Eye, EyeOff } from 'lucide-react';
import AdminSidebar from '@/components/admin/admin-sidebar';
import { cn } from '@/lib/utils';

const ADMIN_PASSWORD = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || 'SAHILn6472';
const AUTH_KEY = 'admin_authenticated';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(true);
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState(false);
  const { toast } = useToast();
  const pathname = usePathname();

  React.useEffect(() => {
    try {
      const storedAuth = localStorage.getItem(AUTH_KEY);
      if (storedAuth === 'true') {
        setIsAuthenticated(true);
      }
    } catch (e) {
      console.error("Could not read from sessionStorage:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      try {
        localStorage.setItem(AUTH_KEY, 'true');
        setIsAuthenticated(true);
        toast({
          title: 'Login Successful',
          description: 'Welcome to the Admin Panel.',
        });
      } catch (e) {
        setIsAuthenticated(true);
      }
    } else {
      toast({
        title: 'Login Failed',
        description: 'Incorrect password. Please try again.',
        variant: 'destructive',
      });
      setPassword('');
    }
  };

  if (isLoading) return null;
  
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-muted/40 p-4 w-full max-w-[100vw] overflow-x-hidden">
        <Card className="w-full max-w-sm rounded-[2rem] border shadow-2xl glass-card">
           <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
                <ShieldCheck className="h-10 w-10 text-primary" />
            </div>
            <CardTitle className="text-2xl font-black">Admin Access</CardTitle>
            <CardDescription className="text-xs font-medium">Please enter your master password to enter.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="password-input" className="text-[10px] font-bold uppercase tracking-widest pl-1">Password</label>
                <div className="relative">
                    <Input
                        id="password-input"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        className="pr-10 rounded-xl bg-muted/50 border-none h-11"
                    />
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute inset-y-0 right-0 h-full w-10 text-muted-foreground hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                    >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                </div>
              </div>
              <Button type="submit" className="w-full h-11 font-bold rounded-xl shadow-xl shadow-primary/20 bg-primary hover:bg-primary/90 text-primary-content">
                Enter Admin Hub
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isNewCrm = pathname.startsWith('/admin-rijvan/new-crm');

  if (isNewCrm) {
    return (
      <div className="min-h-screen bg-slate-50 w-full max-w-[100vw] overflow-x-hidden">
        {children}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 w-full max-w-[100vw] overflow-x-hidden">
      <div className="hidden lg:block shrink-0">
        <AdminSidebar 
          isCollapsed={isSidebarCollapsed} 
          onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)} 
        />
      </div>
      <div className="flex-1 flex flex-col min-h-screen w-full max-w-full overflow-x-hidden relative">
        <div className="w-full max-w-full mx-auto overflow-x-hidden px-0">
            {children}
        </div>
      </div>
    </div>
  );
}
