import Link from "next/link";
export default function NotFound() {
  return (
    <div className="container-x grid min-h-[50vh] place-items-center py-20 text-center">
      <div>
        <p className="font-display text-8xl font-extrabold text-lime">404</p>
        <p className="mt-2 font-display text-3xl font-bold uppercase">Offside — page not found</p>
        <Link href="/" className="mt-8 inline-block rounded-full bg-lime px-7 py-3 text-sm font-extrabold uppercase text-black">Back to the pitch</Link>
      </div>
    </div>
  );
}
