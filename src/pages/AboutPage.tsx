import { Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SafeImage } from '../components/CommonUI';
import { useStore } from '../context/StoreContext';

export function AboutPage() {
  const { settings } = useStore();

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-14">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#800B18]">
            Our Heritage & Mission
          </p>
          <h1 className="font-display text-4xl font-bold text-[#241B19] leading-tight">
            Bringing Sindhi Heritage to Every Home
          </h1>
          <p className="text-base text-[#4A3B37] leading-relaxed">
            {settings?.aboutUs ||
              'Rilli.com connects master craftspeople, rural needlewomen cooperatives, and heritage food producers across Sindh directly with households throughout Pakistan.'}
          </p>
          <p className="text-sm text-[#5C4B46] leading-relaxed">
            From hand-appliquéd Tharparkar Rilli quilts and Larkana mirrorwork Topis to single-estate Khairpur Aseel dates, wild Sidr honey, and freshly churned white Makhan, every order sustains traditional livelihoods while guaranteeing purity and honest pricing.
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center justify-center px-6 py-3 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812]"
          >
            Explore Our Catalogue
          </Link>
        </div>

        <div className="lg:col-span-6 aspect-[16/10] rounded-2xl overflow-hidden border border-[#E9DAC9]">
          <SafeImage
            src="/src/assets/images/hero_sindhi_heritage_1796295523202.jpg"
            alt="Sindhi heritage crafts and pure foods"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      <section className="bg-white border border-[#E9DAC9] rounded-2xl p-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-2">
          <MapPin className="w-5 h-5 text-[#800B18]" />
          <h2 className="font-display text-lg font-semibold text-[#241B19]">Dispatch Hub</h2>
          <p className="text-sm text-[#5C4B46]">{settings?.address || 'Hyderabad, Sindh, Pakistan'}</p>
        </div>
        <div className="space-y-2">
          <Phone className="w-5 h-5 text-[#800B18]" />
          <h2 className="font-display text-lg font-semibold text-[#241B19]">Customer Support</h2>
          <p className="text-sm text-[#5C4B46]">{settings?.contactPhone || '+92 300 2849102'}</p>
        </div>
        <div className="space-y-2">
          <Mail className="w-5 h-5 text-[#800B18]" />
          <h2 className="font-display text-lg font-semibold text-[#241B19]">Order Inquiries</h2>
          <p className="text-sm text-[#5C4B46]">{settings?.contactEmail || 'orders@rilli.com'}</p>
        </div>
      </section>
    </main>
  );
}
