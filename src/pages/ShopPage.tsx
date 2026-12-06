import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { ProductCard } from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/BrandLoader';
import type { Category, Product } from '../types';

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const selectedCategory = searchParams.get('category') || 'all';
  const urlSearch = searchParams.get('search') || '';
  const selectedSort = searchParams.get('sort') || 'featured';
  const selectedSize = searchParams.get('size') || '';
  const inStockOnly = searchParams.get('inStock') === 'true';
  const maxPrice = searchParams.get('maxPrice') || '';

  const [searchInput, setSearchInput] = useState(urlSearch);

  useEffect(() => {
    setSearchInput(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((res) => setCategories(res.categories))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (urlSearch.trim()) params.set('search', urlSearch.trim());
    if (selectedSort) params.set('sort', selectedSort);
    if (selectedSize) params.set('size', selectedSize);
    if (inStockOnly) params.set('inStock', 'true');
    if (maxPrice) params.set('maxPrice', maxPrice);

    apiRequest<{ products: Product[] }>(`/api/products?${params.toString()}`)
      .then((res) => {
        if (active) setProducts(res.products);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory, urlSearch, selectedSort, selectedSize, inStockOnly, maxPrice]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all' || value === 'false') next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const availableSizes = useMemo(() => ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'], []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 sm:py-8 pb-24 md:pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950">RJ Shoes Collection</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Quality footwear with Cash on Delivery across Pakistan • <span className="font-urdu">تمام مصنوعات</span>
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParam('search', searchInput.trim());
          }}
          className="flex items-center gap-2 w-full md:w-auto"
        >
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search shoes..."
              className="w-full bg-white border border-zinc-300 rounded-xl pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <select
            aria-label="Sort products"
            value={selectedSort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="bg-white border border-zinc-300 rounded-xl px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
          >
            <option value="featured">Featured First</option>
            <option value="newest">Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </form>
      </div>

      {/* Category Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6">
        <button
          type="button"
          onClick={() => updateParam('category', 'all')}
          className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-zinc-950 text-amber-300 shadow'
              : 'bg-white border border-zinc-200 text-zinc-700 hover:border-amber-400'
          }`}
        >
          All Shoes
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => updateParam('category', cat.slug)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              selectedCategory === cat.slug
                ? 'bg-zinc-950 text-amber-300 shadow'
                : 'bg-white border border-zinc-200 text-zinc-700 hover:border-amber-400'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-zinc-200 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-500">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filters:
          </span>

          <select
            aria-label="Filter by size"
            value={selectedSize}
            onChange={(e) => updateParam('size', e.target.value)}
            className="bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-1.5 text-xs font-semibold"
          >
            <option value="">Any Size</option>
            {availableSizes.map((s) => (
              <option key={s} value={s}>Size {s}</option>
            ))}
          </select>

          <select
            aria-label="Filter by max price"
            value={maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-1.5 text-xs font-semibold"
          >
            <option value="">Any Price</option>
            <option value="2000">Under Rs. 2,000</option>
            <option value="3000">Under Rs. 3,000</option>
            <option value="4000">Under Rs. 4,000</option>
          </select>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 cursor-pointer">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : 'false')}
              className="rounded border-zinc-300 accent-zinc-950"
            />
            In Stock Only
          </label>
        </div>

        <div className="flex items-center gap-3 text-xs text-zinc-500">
          <span>Showing <strong>{products.length}</strong> shoes</span>
          {(selectedCategory !== 'all' || urlSearch || selectedSize || inStockOnly || maxPrice) && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-[#C81E24] font-bold hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <ProductCardSkeleton key={n} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-zinc-200 p-12 text-center">
          <Filter className="w-10 h-10 text-zinc-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-zinc-900">No matching shoes found</h2>
          <p className="text-sm text-zinc-500 mt-1">Try clearing your filters or searching another term.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 bg-zinc-950 text-amber-300 font-bold text-sm px-5 py-2.5 rounded-full"
          >
            Show All Shoes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
