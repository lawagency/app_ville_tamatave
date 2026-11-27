import EspaceLayoutClient from "./EspaceLayoutClient";

export const instant = false;

export default function EspaceLayout({ children }: { children: React.ReactNode }) {
  return <EspaceLayoutClient>{children}</EspaceLayoutClient>;
}
