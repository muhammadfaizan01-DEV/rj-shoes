import { Link } from 'react-router-dom';
import { Award, Banknote, RefreshCw, Truck } from 'lucide-react';
import { Logo } from '../components/Logo';

export function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-10">
      <div className="bg-[#0A0A0C] text-white rounded-3xl p-8 sm:p-12 border border-amber-500/30 text-center space-y-4">
        <div className="flex justify-center">
          <Logo size="lg" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white pt-2">
          Har Kadam Mein Style — <span className="font-urdu text-amber-300">خوبصورت جوتے، بہتر قیمت میں</span>
        </h1>
        <p className="text-sm sm:text-base text-zinc-300 max-w-2xl mx-auto leading-relaxed">
          RJ Shoes was built with a simple promise: deliver fashionable, durable, and ultra-comfortable
          footwear for the entire family without inflated retail markups. From Karachi&apos;s bustling streets
          to doorsteps across Pakistan, every pair is inspected before dispatch.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2">
          <Truck className="w-7 h-7 text-[#C81E24]" />
          <h2 className="font-extrabold text-lg text-zinc-950">Fast Karachi Delivery</h2>
          <p className="text-sm text-zinc-600">
            Same-day or next-day courier delivery across Karachi, plus reliable 2–4 day shipping to Lahore,
            Islamabad, Rawalpindi, Hyderabad, Multan, and nationwide.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2">
          <Award className="w-7 h-7 text-amber-600" />
          <h2 className="font-extrabold text-lg text-zinc-950">100% Quality Guarantee</h2>
          <p className="text-sm text-zinc-600">
            Every sneaker, formal loafer, sandal, and kids shoe undergoes sole-flex and stitching checks before
            leaving our warehouse.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2">
          <Banknote className="w-7 h-7 text-emerald-700" />
          <h2 className="font-extrabold text-lg text-zinc-950">Cash on Delivery (COD)</h2>
          <p className="text-sm text-zinc-600">
            Shop with complete peace of mind. Inspect your parcel upon arrival and pay cash at your doorstep.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-6 space-y-2">
          <RefreshCw className="w-7 h-7 text-zinc-900" />
          <h2 className="font-extrabold text-lg text-zinc-950">7-Day Size Exchange</h2>
          <p className="text-sm text-zinc-600">
            Didn&apos;t get the exact fit? Message our 24/7 WhatsApp desk on <strong>03222178251</strong> within 7
            days for a hassle-free size swap on unworn pairs.
          </p>
        </div>
      </div>

      <div className="text-center">
        <Link
          to="/shop"
          className="inline-block bg-[#C81E24] hover:bg-[#A5161B] text-white font-extrabold px-8 py-3.5 rounded-full shadow-lg"
        >
          Explore Full Collection →
        </Link>
      </div>
    </div>
  );
}
