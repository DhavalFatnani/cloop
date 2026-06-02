import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { VariantProps } from "class-variance-authority";

type IconButtonProps = React.ComponentProps<typeof Button> &
  VariantProps<typeof buttonVariants> & {
    "aria-label": string;
  };

export function IconButton({
  className,
  size = "icon",
  variant = "ghost",
  ...props
}: IconButtonProps) {
  return (
    <Button
      size={size}
      variant={variant}
      className={cn("shrink-0", className)}
      {...props}
    />
  );
}
