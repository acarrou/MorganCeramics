import { initialProfile } from "@/lib/shop";
import { getStudio } from "@/lib/data";
import { chatGPTSignInPath, chatGPTSignOutPath } from "../chatgpt-auth";
import { Logo } from "../art";
import Studio from "./Studio";
import { PasswordForm, LockControl } from "./Gate";
import "./gate.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Private studio — Morgan Ceramics",
  robots: "noindex,nofollow,noarchive",
  referrer: "no-referrer" as const,
};
export default async function Page() {
  const access = await getStudio();
  if (access.state === "open")
    return (
      <main className="private-area">
        <header className="studio-bar">
          <div className="shell">
            <Logo />
            <LockControl remaining={access.expires - Date.now()} />
          </div>
        </header>
        <Studio
          data={access.data}
          catalog={{ owner: access.owner, profile: access.profile }}
        />
      </main>
    );
  return (
    <main className="gate">
      <div className="gate-photo">
        <img src={initialProfile.image} alt="" />
      </div>
      <div className="gate-side">
        <div className="gate-content">
          <Logo />
          <div className="eyebrow">Private studio</div>
          {access.state === "denied" ? (
            <>
              <h1>
                Private <em>access</em>
              </h1>
              <p>
                This account doesn’t have access to the studio. Sign in with the
                account the owner added.
              </p>
              <a
                href={chatGPTSignOutPath("/studio")}
                className="primary"
                target="_top"
              >
                Switch accounts
              </a>
            </>
          ) : access.state === "anonymous" ? (
            <>
              <h1>
                Studio <em>sign in</em>
              </h1>
              <p>Sign in with your studio account to continue.</p>
              <a
                href={chatGPTSignInPath("/studio")}
                className="primary"
                target="_top"
              >
                Sign in with ChatGPT
              </a>
            </>
          ) : (
            <>
              <h1>
                {access.state === "setup" ? (
                  <>
                    Set your <em>password</em>
                  </>
                ) : (
                  <>
                    Welcome <em>back</em>
                  </>
                )}
              </h1>
              <p>
                {access.state === "setup"
                  ? "Create a studio password for your account. You’ll use it to manage the shop on this private page."
                  : "Enter your studio password to manage listings, photos and orders."}
              </p>
              <PasswordForm
                mode={access.state === "setup" ? "setup" : "unlock"}
              />
            </>
          )}
          <a className="underlined gate-back" href="/shop">
            Back to shop
          </a>
        </div>
      </div>
    </main>
  );
}
