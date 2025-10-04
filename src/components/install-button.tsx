
'use client';

import { usePwaInstall } from '@/hooks/usePwaInstall';
import { Button, ButtonProps } from '@/components/ui/button';
import { Download } from 'lucide-react';
import React from 'react';

interface InstallButtonProps extends Omit<ButtonProps, 'onClick'> {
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
          className="w-full bg-green-500 border-white hover:bg-green-600 hover:text-white text-white font-bold py-6 text-base rounded-xl"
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
          className="w-full"
          {...props}
        >
          <Download className="mr-2 h-4 w-4" />
          Install App
      </Button>
    );
  }


  return (
    <Button onClick={handleInstall} variant="ghost" size="sm" className="inline-flex bg-green-200/50 backdrop-blur-sm rounded-xl text-green-900 font-semibold hover:bg-green-200/70" {...props}>
      <Download className="h-4 w-4 mr-2" />
      Install App
    </Button>
  );
};

export default InstallButton;
