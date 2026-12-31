import type { Metadata } from "next";
import { You } from "./you";

export const metadata: Metadata = { title: "Your profiles" };

export default function Page() {
  return <You />;
}
