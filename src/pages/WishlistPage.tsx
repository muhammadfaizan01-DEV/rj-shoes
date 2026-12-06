import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useWishlist } from '../contexts/WishlistContext';
import { apiRequest } from '../lib/api';
import { ProductCard } from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/BrandLoader';
import type { Product } from '../types';

export function WishlistPage() {
  const { ids } = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ products: Product[] }>('/api/products')
      .then((res) => setProducts(res.products))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const wishlisted = products.filter((p) => ids.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 mb-6">
        Saved Wishlist ({wishlisted.length})
      </h1>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <ProductCardSkeleton key={n} />
          ))}
        </div>
      ) : wishlisted.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200 p-12 text-center">
          <Heart className="w-12 h-12 text-zinc-300 mx-auto mb-3" />
          <p className="font-bold text-zinc-900">Your wishlist is empty</p>
          <p className="text-sm text-zinc-500 mt-1">Tap the heart icon on any shoe to save it for later.</p>
          <Link to="/shop" className="inline-block mt-5 bg-zinc-950 text-amber-300 font-bold px-6 py-2.5 rounded-full text-sm">
            Explore Shoes
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {wishlisted.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
