'use client';

import * as React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ShoppingBag, Eye, EyeOff, Lock } from 'lucide-react';

const SHOP_ADMIN_PASSWORD = 'SAHILn6472';
const AUTH_KEY = 'shop_admin_authenticated';

export default function ShopAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(true);
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const { toast } = useToast();

  React.useEffect(() => {
    try {
      const storedAuth = localStorage.getItem(AUTH_KEY);
      if (storedAuth === 'true') {
        setIsAuthenticated(true);
      }
    } catch (e) {
      console.error("Could not read auth status:", e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
      if (password === SHOP_ADMIN_PASSWORD) {
      try {
        localStorage.setItem(AUTH_KEY, 'true');
        setIsAuthenticated(true);
        toast({
          title: 'Welcome Back, Avesh!',
          description: 'Access to Shop Dashboard granted.',
        });
      } catch (e) {
        setIsAuthenticated(true);
      }
    } else {
      toast({
        title: 'Incorrect Password',
        description: 'Please enter the correct password to access the shop dashboard.',
        variant: 'destructive',
      });
      setPassword('');
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-emerald-800 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-tr from-slate-50 via-slate-100 to-emerald-50/30 p-4 w-full max-w-[100vw] overflow-x-hidden font-sans">
        <Card className="w-full max-w-sm rounded-[2.5rem] border border-slate-100 shadow-2xl bg-white/80 backdrop-blur-md p-2">
          <CardHeader className="text-center pb-4 pt-6">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 border border-emerald-100/50 shadow-inner">
              <ShoppingBag className="h-8 w-8 text-emerald-800 animate-pulse" />
            </div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-800/80 bg-emerald-50 px-3 py-1 rounded-full w-fit mx-auto mb-1">
              Shop Owner Portal
            </span>
            <CardTitle className="text-2xl font-black text-slate-800 tracking-tight">Sanazari Shop</CardTitle>
            <CardDescription className="text-xs font-semibold text-slate-400 mt-1">
              Enter password for Avesh's Dashboard
            </CardDescription>
          </CardHeader>
          <CardContent className="px-6 pb-6">
            <form onSubmit={handleLogin} className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="shop-password" className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400 pl-1">
                    Password
                  </label>
                  <Lock className="w-3.5 h-3.5 text-slate-300" />
                </div>
                <div className="relative">
                  <Input
                    id="shop-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="pr-12 rounded-xl bg-slate-50 border border-slate-100 focus-visible:ring-emerald-700 h-12 text-slate-800 placeholder:text-slate-300 transition-all font-semibold"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute inset-y-0 right-0 h-full w-12 text-slate-400 hover:bg-transparent rounded-r-xl"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4.5 w-4.5 text-slate-500" /> : <Eye className="h-4.5 w-4.5 text-slate-500" />}
                  </Button>
                </div>
              </div>
              <Button type="submit" className="w-full h-12 font-black rounded-xl shadow-lg shadow-emerald-700/20 bg-gradient-to-r from-emerald-700 to-emerald-900 hover:from-emerald-800 hover:to-emerald-950 active:scale-[0.98] text-white transition-all text-sm tracking-wide">
                Unlock Dashboard
              </Button>
            </form>
          </CardContent>
        </Card>
        <span className="text-[10px] font-bold text-slate-300 mt-6 tracking-wide uppercase">
          Powered by Sanazari Tourism V2.0
        </span>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50 w-full max-w-[100vw] overflow-x-hidden font-sans">
      <div className="flex-1 flex flex-col min-h-screen w-full max-w-full overflow-x-hidden relative">
        <div className="w-full max-w-full mx-auto overflow-x-hidden px-0">
          {children}
        </div>
      </div>
    </div>
  );
}
