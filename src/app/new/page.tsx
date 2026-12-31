import type { Metadata } from "next";
import { NewProfile } from "./new-profile";

export const metadata: Metadata = { title: "Create a profile" };

export default function Page() {
  return <NewProfile />;
}
