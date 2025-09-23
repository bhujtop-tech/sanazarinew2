
'use client';

import { usePwaInstall } from '@/hooks/usePwaInstall';
import { Button, ButtonProps } from '@/components/ui/button';
import { Download } from 'lucide-react';
import React from 'react';

interface InstallButtonProps extends Omit<ButtonProps, 'onClick'> {
  variant?: 'header' | 'footer';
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
          className="w-full bg-green-500 border-white hover:bg-green-600 hover:text-white text-white font-bold py-6 text-base rounded-xl"
          {...props}
        >
          <Download className="mr-2 h-5 w-5" />
          Install App for Better Experience
      </Button>
    );
  }

  return (
    <Button onClick={handleInstall} variant="ghost" size="icon" {...props}>
      <Download className="h-5 w-5" />
      <span className="sr-only">Install App</span>
    </Button>
  );
};

export default InstallButton;
