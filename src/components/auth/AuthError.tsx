import { AlertCircle } from "lucide-react";

export function AuthError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-[1rem] border border-red-200 bg-red-50/90 px-4 py-3 text-red-700"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />

      <p className="text-sm font-bold leading-6">{message}</p>
    </div>
  );
}
