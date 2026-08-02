import dynamic from "next/dynamic";

const Dashboard = dynamic(() => import("../components/Dashboard"), {
  ssr: false,
});

export default function Home() {
  return (
    <main className="flex h-screen w-full bg-[#030712] overflow-hidden text-slate-100">
      <Dashboard />
    </main>
  );
}
