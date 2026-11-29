import type { Metadata } from "next";
import { DemoLoginForm } from "@/components/shared/demo-login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Demo sign-in for the Visionary Network workspace",
};

export default function LoginPage() {
  return <DemoLoginForm />;
}
