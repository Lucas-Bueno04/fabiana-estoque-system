import { useId } from "react";
import { cn } from "@/lib/utils";

interface FameDiamondIconProps {
  className?: string;
  size?: number;
}

export function FameDiamondIcon({ className, size = 28 }: FameDiamondIconProps) {
  const id = useId();
  const topGrad = `${id}-top`;
  const centerGrad = `${id}-center`;
  const sideGrad = `${id}-side`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 56"
      width={size}
      height={Math.round((size * 56) / 64)}
      fill="none"
      className={cn("flex-shrink-0", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={topGrad} x1="16" y1="6" x2="48" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde068" />
          <stop offset="50%" stopColor="#e8b82a" />
          <stop offset="100%" stopColor="#d4a017" />
        </linearGradient>
        <linearGradient id={centerGrad} x1="32" y1="20" x2="32" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f5c842" />
          <stop offset="55%" stopColor="#d4a017" />
          <stop offset="100%" stopColor="#a87908" />
        </linearGradient>
        <linearGradient id={sideGrad} x1="6" y1="20" x2="58" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f2c138" />
          <stop offset="50%" stopColor="#d4a017" />
          <stop offset="100%" stopColor="#9e7106" />
        </linearGradient>
      </defs>
      {/* Mesa superior */}
      <polygon points="16.5,5 47.5,5 42,13.5 22,13.5" fill={`url(#${topGrad})`} />
      {/* Ombro esquerdo */}
      <polygon points="13.5,5.5 19,14.5 13,18.5 5,18.5" fill={`url(#${sideGrad})`} />
      {/* Ombro direito */}
      <polygon points="50.5,5.5 59,18.5 51,18.5 45,14.5" fill={`url(#${sideGrad})`} />
      {/* Triângulo central inferior */}
      <polygon points="22.5,21.5 41.5,21.5 32,50.5" fill={`url(#${centerGrad})`} />
      {/* Asa inferior esquerda */}
      <polygon points="5,21.5 18,21.5 29,50.5" fill={`url(#${sideGrad})`} />
      {/* Asa inferior direita */}
      <polygon points="46,21.5 59,21.5 35,50.5" fill={`url(#${sideGrad})`} />
    </svg>
  );
}

interface FameIconBadgeProps {
  className?: string;
  iconSize?: number;
}

export function FameIconBadge({ className, iconSize = 22 }: FameIconBadgeProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-xl border border-[#2a2a2a] bg-[#141414]",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_4px_12px_rgba(0,0,0,0.4)]",
        className
      )}
    >
      <FameDiamondIcon size={iconSize} />
    </div>
  );
}

export function FameGeometricAccent({ className }: { className?: string }) {
  const id = useId();
  const facet1 = `${id}-f1`;
  const facet2 = `${id}-f2`;
  const edge = `${id}-edge`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 180 72"
      fill="none"
      preserveAspectRatio="xMaxYMid slice"
      className={cn("pointer-events-none select-none", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={facet1} x1="80" y1="0" x2="180" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde068" stopOpacity="0.45" />
          <stop offset="50%" stopColor="#d4a017" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#141414" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={facet2} x1="120" y1="0" x2="180" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f5c842" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#8f6506" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id={edge} x1="100" y1="0" x2="180" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde068" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#d4a017" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <polygon points="118,0 180,0 180,32 88,48" fill={`url(#${facet2})`} />
      <polygon points="88,48 180,32 180,72 130,72" fill={`url(#${facet1})`} />
      <polygon points="118,0 88,48 52,72 130,72" fill={`url(#${facet1})`} opacity="0.55" />
      <polyline points="118,0 88,48 180,32" stroke={`url(#${edge})`} strokeWidth="1" />
      <line x1="145" y1="22" x2="132" y2="72" stroke={`url(#${edge})`} strokeWidth="0.8" opacity="0.6" />
    </svg>
  );
}
