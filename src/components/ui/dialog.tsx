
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

// Keyboard fix: when the on-screen keyboard opens, fixed dialogs stay sized to the full screen,
// so the bottom of a form hides behind the keyboard and cannot be scrolled. Some phones / web
// views do not report the keyboard at all (the page keeps its full height), so we also switch on
// "keyboard mode" whenever a text field inside a dialog is focused on a touch screen. In keyboard
// mode the dialog sits in the visible area above the keyboard and scrolls inside, and the
// focused field is scrolled into view.
let kbInstalled = false;
function installKeyboardFix() {
  if (kbInstalled || typeof window === "undefined") return;
  kbInstalled = true;
  const root = document.documentElement;
  const vv = window.visualViewport;
  const touch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  let fullH = window.innerHeight;
  let lastW = window.innerWidth;

  const textField = (el: Element | null): el is HTMLElement => {
    if (!el || !(el as HTMLElement).closest?.('[role="dialog"],[role="alertdialog"]')) return false;
    if (el.tagName === "TEXTAREA") return true;
    if (el.tagName !== "INPUT") return false;
    const t = ((el as HTMLInputElement).type || "text").toLowerCase();
    return !["checkbox", "radio", "button", "submit", "date", "datetime-local", "time", "month", "week", "file", "range", "color", "hidden"].includes(t);
  };

  const apply = () => {
    if (window.innerWidth !== lastW) { lastW = window.innerWidth; fullH = window.innerHeight; }
    fullH = Math.max(fullH, window.innerHeight);
    const visible = vv ? vv.height : window.innerHeight;
    const top = vv ? vv.offsetTop : 0;
    const reported = visible < fullH * 0.85;               // browser told us about the keyboard
    const focused = touch && textField(document.activeElement); // keyboard is (almost surely) open
    if (!reported && !focused) {
      root.style.removeProperty("--vv-h");
      root.style.removeProperty("--vv-mid");
      root.removeAttribute("data-kb");
      return;
    }
    // If the keyboard was not reported, assume it covers ~45% of the screen.
    const h = reported ? visible : Math.round(fullH * 0.55);
    root.style.setProperty("--vv-h", `${h}px`);
    root.style.setProperty("--vv-mid", `${top + h / 2}px`);
    root.setAttribute("data-kb", "1");
  };

  const reveal = () => {
    const el = document.activeElement;
    if (textField(el)) setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 80);
  };

  vv?.addEventListener("resize", () => { apply(); reveal(); });
  vv?.addEventListener("scroll", apply);
  window.addEventListener("resize", () => { apply(); reveal(); });
  document.addEventListener("focusin", () => { apply(); reveal(); setTimeout(() => { apply(); reveal(); }, 350); });
  document.addEventListener("focusout", () => setTimeout(apply, 120));
  apply();
}

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => {
  React.useEffect(() => { installKeyboardFix(); }, []);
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
