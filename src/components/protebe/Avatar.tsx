import type { PartnerId, PartnerInfo } from "@/lib/couple";

const sizes = {
  sm: "h-9 w-9 text-xs",
  md: "h-12 w-12 text-sm",
  lg: "h-20 w-20 text-xl",
  xl: "h-28 w-28 text-3xl",
};

export function Avatar({
  partner,
  info,
  size = "md",
  online,
}: {
  partner: PartnerId;
  info: PartnerInfo;
  size?: keyof typeof sizes;
  online?: boolean;
}) {
  const ring = partner === "frantisek" ? "ring-him/60" : "ring-her/60";
  const bg = partner === "frantisek" ? "bg-him/20 text-him" : "bg-her/20 text-her";

  return (
    <div className="relative shrink-0">
      <div
        className={`${sizes[size]} ${bg} flex items-center justify-center overflow-hidden rounded-full ring-2 ${ring} font-serif`}
      >
        {info.avatarUrl ? (
          <img
            src={info.avatarUrl}
            alt={info.fullName}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <span>{info.name.slice(0, 1)}</span>
        )}
      </div>
      {online !== undefined && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background ${
            online ? "bg-emerald-400" : "bg-muted-foreground/60"
          }`}
        />
      )}
    </div>
  );
}
