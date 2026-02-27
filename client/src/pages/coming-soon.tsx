import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { BackgroundBlobs } from "@/components/BackgroundBlobs";

export default function ComingSoon({ title }: { title: string }) {
  return (
    <main className="h-screen w-screen relative flex items-center justify-center p-4 overflow-hidden bg-slate-50">
      <BackgroundBlobs />
      <div className="absolute top-6 left-6 z-10">
        <Link href="/" className="inline-flex items-center px-4 py-2 bg-white/50 hover:bg-white rounded-full font-bold text-slate-700 shadow-sm backdrop-blur transition-all hover:scale-105">
          <ArrowLeft className="w-5 h-5 mr-2" /> Hub
        </Link>
      </div>
      <div className="text-center glass-panel p-12 rounded-[3rem] max-w-xl shadow-2xl relative z-10">
        <h1 className="text-5xl font-bold text-slate-800 mb-4 font-display">{title}</h1>
        <p className="text-xl text-slate-500 font-medium mb-8">This tool is currently being prepared for your classroom. Check back soon!</p>
        <Link href="/">
          <button className="px-8 py-4 bg-slate-800 text-white rounded-2xl font-bold text-xl hover:bg-slate-700 transition-all shadow-lg">
            Back to Hub
          </button>
        </Link>
      </div>
    </main>
  );
}
