
'use client';

import { usePwaInstall } from '@/hooks/usePwaInstall';
import { Button, ButtonProps } from '@/components/ui/button';
import { Download } from 'lucide-react';
import React from 'react';

interface InstallButtonProps extends Omit<ButtonProps, 'onClick' | 'variant'> {
  variant?: 'header' | 'footer' | 'outline';
}

const InstallButton: React.FC<InstallButtonProps> = ({ variant = 'header', ...props }) => {
  const { canInstall, handleInstall } = usePwaInstall();

  if (!canInstall) {
    return null;
  }

  if (variant === 'footer') {
    return (
       <Button 
          onClick={handleInstall}
          variant="outline" 
          className="w-full bg-gradient-to-r from-emerald-500 to-green-600 border-none hover:from-emerald-600 hover:to-green-700 text-white font-bold py-6 text-base rounded-2xl shadow-lg shadow-emerald-500/20 transition-all duration-300 hover:scale-[1.01]"
          {...props}
        >
          <Download className="mr-2 h-5 w-5" />
          Install App for Better Experience
      </Button>
    );
  }

  if (variant === 'outline') {
    return (
       <Button 
          onClick={handleInstall}
          variant="outline" 
          size="lg"
          className="w-full rounded-2xl border-border/80 hover:bg-muted"
          {...props}
        >
          <Download className="mr-2 h-4 w-4" />
          Install App
      </Button>
    );
  }


  return (
    <Button 
      onClick={handleInstall} 
      variant="ghost" 
      size="sm" 
      className="inline-flex bg-emerald-100/60 dark:bg-emerald-500/10 backdrop-blur-sm rounded-2xl text-emerald-950 dark:text-emerald-400 font-semibold hover:bg-emerald-100/80 dark:hover:bg-emerald-500/20" 
      {...props}
    >
      <Download className="h-4 w-4 mr-2" />
      Install App
    </Button>
  );
};

export default InstallButton;
