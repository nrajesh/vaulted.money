import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import logoSquareDark from "@/assets/logo-square-dark.svg";
import logoSquareLight from "@/assets/logo-square-light.svg";

type BrandLockupSize = "header" | "sidebar" | "hero" | "mobile";

interface BrandLockupProps {
  size?: BrandLockupSize;
  className?: string;
  nameClassName?: string;
  iconWrapperClassName?: string;
  imageClassName?: string;
  showName?: boolean;
}

const sizeStyles: Record<
  BrandLockupSize,
  {
    wrapper: string;
    iconWrapper: string;
    title: string;
  }
> = {
  header: {
    // Font-size on the wrapper is the shared scale unit.
    // Icon is h-[2.5em]/w-[2.5em] so it is always exactly 2.5× the text at every width.
    // Square logo fills the container fully; rectangular logo would letterbox to ~56%.
    // From xl the homepage menu sits beside it in a row capped at 1280px, so
    // it grows more slowly there and stops at 2.5rem, leaving room for every
    // menu item at any width.
    wrapper:
      "gap-2 sm:gap-3 text-[clamp(1.4rem,3.5vw,2.7rem)] xl:text-[clamp(1.4rem,2.6vw,2.5rem)]",
    iconWrapper: "h-[2.5em] w-[2.5em] shrink-0",
    title: "text-[1em]",
  },
  sidebar: {
    wrapper: "gap-0",
    iconWrapper:
      "h-12 w-12 sm:h-14 sm:w-14 rounded-xl border border-transparent",
    title: "text-[1.05rem] sm:text-[1.12rem]",
  },
  hero: {
    wrapper: "flex-col gap-0.5 text-center",
    iconWrapper: "h-28 w-28 sm:h-40 sm:w-40 lg:h-48 lg:w-48",
    // Capped by screen width so the one-line name fits narrow phones at
    // larger text sizes.
    title: "text-[min(2.85rem,11vw)] sm:text-5xl lg:text-6xl",
  },
  mobile: {
    wrapper: "gap-2.5",
    iconWrapper: "h-11 w-11 rounded-xl border border-transparent",
    title: "text-[1.4rem]",
  },
};

const BrandLockup = ({
  size = "header",
  className,
  nameClassName,
  iconWrapperClassName,
  imageClassName,
  showName = true,
}: BrandLockupProps) => {
  const { resolvedTheme } = useTheme();
  const styles = sizeStyles[size];

  return (
    <div className={cn("flex items-center", styles.wrapper, className)}>
      <div
        className={cn(
          "flex shrink-0 items-center justify-center overflow-hidden",
          styles.iconWrapper,
          iconWrapperClassName,
        )}
      >
        <img
          src={resolvedTheme === "dark" ? logoSquareDark : logoSquareLight}
          alt="Vaulted Money"
          className={cn(
            "h-full w-full shrink-0 object-contain",
            imageClassName,
          )}
        />
      </div>

      {showName && (
        <span
          className={cn(
            "app-brand-wordmark min-w-0 whitespace-nowrap font-black leading-none tracking-normal",
            styles.title,
            nameClassName,
          )}
        >
          Vaulted Money
        </span>
      )}
    </div>
  );
};

export default BrandLockup;
