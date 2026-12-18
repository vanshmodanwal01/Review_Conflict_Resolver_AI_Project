import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, TrendingUp, Laptop, ChevronRight, Star, X } from 'lucide-react';
import { searchProducts, listProducts } from '../api/client';
import type { Product } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [recent, setRecent] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [recentLoading, setRecentLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    listProducts(20)
      .then(r => setRecent(r.data || []))
      .catch(() => setError('Could not connect to backend API at http://localhost:8000.'))
      .finally(() => setRecentLoading(false));
  }, []);

  const handleSearch = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setSubmittedQuery('');
      setResults([]);
      setError('');
      return;
    }
    setLoading(true);
    setError('');
    setSubmittedQuery(trimmed);
    try {
      const r = await searchProducts(trimmed);
      const found = r.data || [];
      setResults(found);
      if (found.length === 0) {
        setError(`No laptops found matching "${trimmed}". Currently supported catalog focuses on laptops (e.g. Dell XPS, MacBook Air, Lenovo Legion).`);
      }
    } catch {
      setError('Search failed. Make sure the backend server is running on port 8000.');
    } finally {
      setLoading(false);
    }
  }, [query]);

  const clearSearch = () => {
    setQuery('');
    setSubmittedQuery('');
    setResults([]);
    setError('');
  };

  const displayList = submittedQuery ? results : recent;

  return (
    <div className="min-h-screen bg-gray-950 pt-14">
      {/* Hero */}
      <div className="max-w-3xl mx-auto px-4 pt-16 pb-10 text-center">
        <div className="inline-flex items-center gap-2 bg-brand-900/40 border border-brand-700/50 rounded-full px-4 py-1.5 text-sm text-brand-300 mb-6">
          <TrendingUp className="w-4 h-4" />
          AI-Powered Review Intelligence
        </div>
        <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 leading-tight">
          Why Do Customers Disagree?
        </h1>
        <p className="text-lg text-gray-400 mb-10">
          Search for a laptop to discover conflicting opinions and understand{' '}
          <span className="text-brand-300 font-medium">why</span> different customers have
          completely different experiences.
        </p>

        {/* Search bar */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input
              value={query}
              onChange={e => {
                setQuery(e.target.value);
                if (!e.target.value.trim()) {
                  setSubmittedQuery('');
                  setResults([]);
                  setError('');
                }
              }}
              placeholder='Try "Dell XPS", "MacBook Air", or "Lenovo Legion"…'
              className="w-full pl-11 pr-10 py-3.5 bg-gray-900 border border-gray-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition"
            />
            {query && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3.5 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-medium rounded-xl transition-colors flex items-center gap-2"
          >
            {loading ? <LoadingSpinner size="sm" /> : <Search className="w-4 h-4" />}
            {loading ? 'Searching…' : 'Search'}
          </button>
        </form>

        {error && (
          <div className="mt-4 bg-red-950/40 border border-red-800/60 rounded-xl px-4 py-3 text-red-300 text-sm">
            {error}
          </div>
        )}
      </div>

      {/* Results */}
      <div className="max-w-3xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            {submittedQuery ? `Search Results for "${submittedQuery}"` : 'Available Products'}
          </h2>
          {submittedQuery && (
            <button
              type="button"
              onClick={clearSearch}
              className="text-xs text-brand-400 hover:text-brand-300"
            >
              Show all available laptops
            </button>
          )}
        </div>

        {recentLoading && !submittedQuery && <LoadingSpinner className="mt-8" label="Loading products…" />}

        <div className="grid gap-3">
          {displayList.map(p => (
            <button
              key={p.id}
              onClick={() => navigate(`/products/${p.id}`)}
              className="flex items-center gap-4 bg-gray-900 border border-gray-800 hover:border-brand-600 rounded-xl p-4 text-left transition-colors group w-full"
            >
              <div className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center flex-shrink-0">
                <Laptop className="w-5 h-5 text-brand-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-white truncate">{p.title}</p>
                <p className="text-sm text-gray-500">
                  {p.brand} · {p.category}
                  {p.model_number ? ` · ${p.model_number}` : ''}
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-3 text-xs text-gray-400">
                <span className="flex items-center gap-1 text-yellow-400">
                  <Star className="w-3.5 h-3.5 fill-yellow-400" />
                  {p.average_rating.toFixed(1)}
                </span>
                <span>{p.total_reviews} reviews</span>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-brand-400 flex-shrink-0 transition-colors" />
            </button>
          ))}
        </div>

        {displayList.length === 0 && !loading && !recentLoading && !submittedQuery && (
          <div className="text-center py-12 text-gray-600">
            <Laptop className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No products yet. Add data via the backend seed script.</p>
          </div>
        )}
      </div>
    </div>
  );
}
