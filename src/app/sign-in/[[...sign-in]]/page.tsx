import { SignIn } from "@clerk/nextjs";

import { Logo } from "@/components/ui/logo";

export default function SignInPage() {
  return (
    <div className="repoviz-canvas min-h-screen flex flex-col">
      <header className="px-6 h-14 flex items-center">
        <Logo />
      </header>
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="repoviz-frosted rounded-panel p-6 sm:p-8 w-full max-w-md">
          <SignIn
            routing="path"
            path="/sign-in"
            signUpUrl="/sign-in"
            forceRedirectUrl="/app/graph"
            appearance={{
              variables: {
                colorPrimary: "#E8A87C",
                colorBackground: "rgba(255, 251, 245, 0.6)",
                borderRadius: "10px",
              },
              elements: {
                formButtonPrimary:
                  "repoviz-peach-button !shadow-none",
                card: "!shadow-none !bg-transparent",
              },
            }}
          />
        </div>
      </div>
    </div>
  );
}