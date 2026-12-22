import { Snowflake } from "lucide-react";

export function ElementorDivider({
  align = "center",
  variant = "dark",
}: {
  align?: "center" | "left";
  variant?: "dark" | "light";
}) {
  const lineColor = variant === "light" ? "border-white" : "border-black";

  return (
    <div
      className={`flex items-center gap-2 my-3 ${
        align === "center" ? "justify-center" : "justify-start"
      }`}
    >
      <span className={`w-10 border-t-[3px] border-double ${lineColor}`} />
      <Snowflake className="w-4 h-4 text-[#f99a08] shrink-0" />
      <span className={`w-10 border-t-[3px] border-double ${lineColor}`} />
    </div>
  );
}
