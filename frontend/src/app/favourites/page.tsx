import { FavList } from "@/components/FavList";
export const metadata = { title: "Favourites" };
export default function Page() {
  return (
    <div className="container-x pt-8">
      <h1 className="font-display text-5xl font-extrabold uppercase md:text-6xl">Favourites</h1>
      <p className="mt-3 text-sm text-muted">Your saved products, kept on this device.</p>
      <FavList />
    </div>
  );
}
