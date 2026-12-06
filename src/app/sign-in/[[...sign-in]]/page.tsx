import { SignIn } from "@clerk/nextjs";

import { AmbientRibbons } from "@/components/ui/ambient-ribbons";
import { Logo } from "@/components/ui/logo";

export default function SignInPage() {
  return (
    <div className="repoviz-canvas min-h-screen flex flex-col relative">
      <AmbientRibbons intense />
      <div className="relative z-[2] flex flex-col min-h-screen">
        <header className="px-6 h-14 flex items-center">
          <Logo />
        </header>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="repoviz-frosted rounded-2xl p-6 sm:p-8 w-full max-w-md border border-[var(--border-panel)]">
            <SignIn
              routing="path"
              path="/sign-in"
              signUpUrl="/sign-in"
              forceRedirectUrl="/app/graph"
              appearance={{
                variables: {
                  colorPrimary: "#c0f046",
                  colorBackground: "rgba(17, 19, 14, 0.85)",
                  borderRadius: "12px",
                },
                elements: {
                  formButtonPrimary: "repoviz-lime-button !shadow-none",
                  card: "!shadow-none !bg-transparent",
                },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}