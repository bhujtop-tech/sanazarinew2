
"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"

import { cn } from "@/lib/utils"

const Dialog = (props: DialogPrimitive.DialogProps) => {
  const { onOpenChange: onOpenChangeProp, open: openProp, ...rest } = props;
  const dialogId = React.useRef(`dialog-${Math.random().toString(36).substr(2, 9)}`);

  const onOpenChange = React.useCallback(
    (open: boolean) => {
      if (onOpenChangeProp) {
        onOpenChangeProp(open);
      }
    },
    [onOpenChangeProp]
  );
  
  React.useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      if (event.state?.dialogId === dialogId.current) {
        onOpenChange(false);
      }
    };

    if (openProp) {
      window.history.pushState({ dialog: "open", dialogId: dialogId.current }, "");
      window.addEventListener("popstate", onPopState);
    } else {
      if (window.history.state?.dialogId === dialogId.current) {
        window.history.back();
      }
    }

    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [openProp, onOpenChange]);


  return <DialogPrimitive.Root open={openProp} onOpenChange={onOpenChange} {...rest} />;
};


const DialogTrigger = DialogPrimitive.Trigger

const DialogPortal = DialogPrimitive.Portal

const DialogClose = DialogPrimitive.Close

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/80 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
))
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName

// Keyboard fix: when the on-screen keyboard opens, the visible area (visualViewport) shrinks but
// fixed dialogs stay sized to the full screen, so the bottom of a form hides behind the keyboard
// and cannot be scrolled. We publish the visible height/centre as CSS vars, dialogs centre in the
// visible area and scroll inside, and the focused field is scrolled into view.
let vvInstalled = false;
function installVisualViewportVars() {
  if (vvInstalled || typeof window === "undefined" || !window.visualViewport) return;
  vvInstalled = true;
  const vv = window.visualViewport;
  const root = document.documentElement;
  const update = () => {
    const keyboardOpen = vv.height < window.innerHeight * 0.85;
    if (keyboardOpen) {
      root.style.setProperty("--vv-h", `${vv.height}px`);
      root.style.setProperty("--vv-mid", `${vv.offsetTop + vv.height / 2}px`);
      root.setAttribute("data-kb", "1");
      const el = document.activeElement as HTMLElement | null;
      if (el && el.closest('[role="dialog"],[role="alertdialog"]') && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) {
        setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 60);
      }
    } else {
      root.style.removeProperty("--vv-h");
      root.style.removeProperty("--vv-mid");
      root.removeAttribute("data-kb");
    }
  };
  vv.addEventListener("resize", update);
  vv.addEventListener("scroll", update);
  update();
}

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => {
  React.useEffect(() => { installVisualViewportVars(); }, []);
  return (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "fixed left-[50%] top-[var(--vv-mid,52%)] max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain z-50 grid w-[90%] max-w-sm translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg",
        className
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
        <X className="h-4 w-4" />
        <span className="sr-only">Close</span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPortal>
  );
})
DialogContent.displayName = DialogPrimitive.Content.displayName

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-1.5 text-center sm:text-left",
      className
    )}
    {...props}
  />
)
DialogHeader.displayName = "DialogHeader"

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
      className
    )}
    {...props}
  />
)
DialogFooter.displayName = "DialogFooter"

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg font-semibold leading-none tracking-tight",
      className
    )}
    {...props}
  />
))
DialogTitle.displayName = DialogPrimitive.Title.displayName

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-muted-foreground", className)}
    {...props}
  />
))
DialogDescription.displayName = DialogPrimitive.Description.displayName

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
}
