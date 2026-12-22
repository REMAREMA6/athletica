import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { officeReady, validSession } from "@/lib/office";
import { login, logout } from "./actions";
import { OPEN } from "./shared";
import { Products } from "./Products";
import { HomeContent } from "./HomeContent";
import { Categories } from "./Categories";
import { Clicks } from "./Clicks";
import { button, input, plain } from "./ui";

export const metadata: Metadata = { title: "Office", robots: { index: false, follow: false } };

type P = { searchParams: Promise<{ tab?: string; part?: string; q?: string; cat?: string; brand?: string; page?: string; new?: string; view?: string; count?: string; p?: string; saved?: string; error?: string }> };
const TABS = [["products", "Products"], ["home", "Home page"], ["categories", "Categories"], ["clicks", "Affiliate clicks"]] as const;

export default async function Office({ searchParams }: P) {
  const all = await searchParams;
  const { tab = "products", part, saved, error } = all;
  const signedIn = OPEN || validSession((await cookies()).get("office_token")?.value);

  if (!officeReady)
    return <div className="container-x py-10"><h1 className="font-display text-3xl font-extrabold uppercase">Office</h1><p className="mt-3 text-sm text-muted">The office is not connected to a database yet.</p></div>;

  if (!signedIn)
    return (
      <div className="container-x py-10">
        <form action={login} className="max-w-sm space-y-4">
          <h1 className="font-display text-3xl font-extrabold uppercase">Office sign in</h1>
          {error && <p role="alert" className="text-sm text-red-400">That password did not work.</p>}
          <label className="block text-sm">Password<input name="password" type="password" required className={input} /></label>
          <button className={button}>Sign in</button>
        </form>
      </div>
    );

  return (
    <div className="container-x space-y-8 py-10">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-extrabold uppercase">Office</h1>
        <form action={logout}><button className={plain}>Sign out</button></form>
      </div>
      <nav aria-label="Office sections" className="flex flex-wrap gap-4 border-b border-line">
        {TABS.map(([k, label]) => <Link key={k} href={`/office?tab=${k}`} className={`pb-3 text-sm font-bold uppercase ${k === tab ? "border-b-2 border-lime text-lime" : "text-muted"}`}>{label}</Link>)}
      </nav>
      {tab === "home" ? <HomeContent part={part} saved={saved} error={error} />
        : tab === "categories" ? <Categories saved={saved} error={error} />
        : tab === "clicks" ? <Clicks />
        : <Products {...all} />}
    </div>
  );
}
