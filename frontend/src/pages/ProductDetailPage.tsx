import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Laptop, ChevronRight, BarChart2, AlertTriangle,
  ArrowLeft, RefreshCw, CheckCircle, Clock, XCircle, Star, User
} from 'lucide-react';
import { getProduct, getAnalysisSummary, triggerAnalysis, getAnalysisJob, getProductReviews } from '../api/client';
import type { Product, AnalysisSummary, Review } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';

type JobStatus = 'idle' | 'pending' | 'running' | 'completed' | 'failed';

export default function ProductDetailPage() {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [summary, setSummary] = useState<AnalysisSummary | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [jobStatus, setJobStatus] = useState<JobStatus>('idle');
  const [jobId, setJobId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    Promise.all([
      getProduct(productId),
      getAnalysisSummary(productId).catch(() => ({ data: null })),
      getProductReviews(productId).catch(() => ({ data: [] })),
    ])
      .then(([pRes, sRes, rRes]) => {
        setProduct(pRes.data);
        setSummary(sRes.data);
        setReviews(rRes.data || []);
      })
      .catch(() => setError('Failed to load product. Make sure the backend is running.'))
      .finally(() => setLoading(false));
  }, [productId]);

  // Poll job status
  useEffect(() => {
    if (!productId || !jobId || jobStatus === 'completed' || jobStatus === 'failed') return;
    const timer = setInterval(async () => {
      try {
        const r = await getAnalysisJob(jobId);
        const job = r.data;
        if (job.status === 'completed') {
          setJobStatus('completed');
          setStatusMsg(`Analysis complete! (${job.detected_conflicts} conflicts detected)`);
          clearInterval(timer);
          const sr = await getAnalysisSummary(productId);
          setSummary(sr.data);
        } else if (job.status === 'failed') {
          setJobStatus('failed');
          setStatusMsg(job.error_message || 'Analysis failed.');
          clearInterval(timer);
        } else {
          setStatusMsg(`Processing (${job.progress_percent}%)…`);
        }
      } catch {
        /* ignore transient poll error */
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [jobId, jobStatus, productId]);

  const handleAnalyze = async (forceRefresh = false) => {
    if (!productId) return;
    setJobStatus('pending');
    setStatusMsg('Starting analysis…');
    try {
      const r = await triggerAnalysis(productId, forceRefresh);
      setJobId(r.data.job_id);
      setJobStatus('running');
      setStatusMsg('Analysis running…');
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setJobStatus('failed');
      setStatusMsg(typeof msg === 'string' ? msg : 'Failed to start analysis.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 pt-14 flex items-center justify-center">
        <LoadingSpinner size="lg" label="Loading product…" />
      </div>
    );
  }
  if (error || !product) {
    return (
      <div className="min-h-screen bg-gray-950 pt-14 flex items-center justify-center text-red-400">
        {error || 'Product not found.'}
      </div>
    );
  }

  const hasAnalysis = Boolean(
    summary && (summary.detected_conflicts_count > 0 || (summary.aspect_breakdown && summary.aspect_breakdown.length > 0))
  );

  const statusIcon = {
    idle: null,
    pending: <Clock className="w-4 h-4 text-yellow-400" />,
    running: <RefreshCw className="w-4 h-4 text-brand-400 animate-spin" />,
    completed: <CheckCircle className="w-4 h-4 text-emerald-400" />,
    failed: <XCircle className="w-4 h-4 text-red-400" />,
  }[jobStatus];

  return (
    <div className="min-h-screen bg-gray-950 pt-14">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button onClick={() => navigate('/')} className="flex items-center gap-1 text-gray-500 hover:text-white text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Search
        </button>

        {/* Product header */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 bg-gray-800 rounded-xl flex items-center justify-center flex-shrink-0">
              <Laptop className="w-7 h-7 text-brand-400" />
            </div>
            <div className="flex-1">
              <h1 className="text-xl font-bold text-white">{product.title}</h1>
              <p className="text-gray-400 text-sm mt-1">
                {product.brand} {product.model_number ? `· ${product.model_number}` : ''} · {product.category}
              </p>
              {product.variants && product.variants.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {product.variants.map(v => (
                    <span key={v.id} className="text-xs bg-gray-800 text-gray-300 px-2.5 py-0.5 rounded-full">
                      {v.raw_variant_string}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-gray-800">
            <div className="text-center">
              <p className="text-2xl font-bold text-white">{reviews.length || product.total_reviews}</p>
              <p className="text-xs text-gray-500 mt-0.5">Reviews</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-white">
                {summary?.average_rating ? summary.average_rating.toFixed(1) : product.average_rating.toFixed(1)}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">Avg Rating</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-400">{summary?.detected_conflicts_count ?? '—'}</p>
              <p className="text-xs text-gray-500 mt-0.5">Conflicts Found</p>
            </div>
          </div>
        </div>

        {/* Analyze CTA */}
        {!hasAnalysis && (
          <div className="bg-brand-900/30 border border-brand-800 rounded-2xl p-6 mb-6 text-center">
            <BarChart2 className="w-10 h-10 text-brand-400 mx-auto mb-3" />
            <h2 className="text-lg font-semibold text-white mb-1">Run AI Analysis</h2>
            <p className="text-gray-400 text-sm mb-4">
              Identify conflicting reviews and get AI-generated explanations for why customers disagree.
            </p>
            <button
              onClick={() => handleAnalyze(false)}
              disabled={jobStatus === 'pending' || jobStatus === 'running'}
              className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white rounded-xl font-medium transition-colors"
            >
              {statusIcon || <BarChart2 className="w-4 h-4" />}
              {jobStatus === 'idle' ? 'Start Analysis' : statusMsg}
            </button>
            {statusMsg && jobStatus !== 'running' && jobStatus !== 'pending' && (
              <p className="text-sm mt-2 text-gray-400">{statusMsg}</p>
            )}
          </div>
        )}

        {hasAnalysis && summary && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
            <Link
              to={`/products/${productId}/dashboard`}
              className="flex items-center gap-3 bg-gray-900 border border-gray-800 hover:border-brand-600 rounded-xl p-4 transition-colors group"
            >
              <BarChart2 className="w-5 h-5 text-brand-400 flex-shrink-0" />
              <div className="text-left min-w-0">
                <p className="font-medium text-white text-sm">Analysis Dashboard</p>
                <p className="text-xs text-gray-500 truncate">Sentiment & aspect charts</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-brand-400 ml-auto flex-shrink-0" />
            </Link>

            <Link
              to={`/products/${productId}/conflicts`}
              className="flex items-center gap-3 bg-gray-900 border border-gray-800 hover:border-orange-700 rounded-xl p-4 transition-colors group"
            >
              <AlertTriangle className="w-5 h-5 text-orange-400 flex-shrink-0" />
              <div className="text-left min-w-0">
                <p className="font-medium text-white text-sm">Conflict Explorer</p>
                <p className="text-xs text-gray-500 truncate">{summary.detected_conflicts_count} conflicts detected</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-orange-400 ml-auto flex-shrink-0" />
            </Link>

            <Link
              to={`/products/${productId}/insights`}
              className="flex items-center gap-3 bg-gray-900 border border-gray-800 hover:border-emerald-700 rounded-xl p-4 transition-colors group"
            >
              <User className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <div className="text-left min-w-0">
                <p className="font-medium text-white text-sm">Personalized Insights</p>
                <p className="text-xs text-gray-500 truncate">Tailored to your use case</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-emerald-400 ml-auto flex-shrink-0" />
            </Link>
          </div>
        )}

        {/* Re-analyze */}
        {hasAnalysis && (
          <button
            onClick={() => handleAnalyze(true)}
            disabled={jobStatus === 'pending' || jobStatus === 'running'}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-white transition-colors disabled:opacity-50 mb-6"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${jobStatus === 'running' ? 'animate-spin' : ''}`} /> Re-run Analysis
            {statusMsg && <span className="text-brand-400 ml-1">{statusMsg}</span>}
          </button>
        )}

        {/* Recent reviews */}
        {reviews.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Customer Reviews ({reviews.length})
            </h2>
            <div className="space-y-3">
              {reviews.map(rev => (
                <div key={rev.id} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="flex items-center gap-0.5 text-yellow-400 text-sm font-medium">
                      <Star className="w-3.5 h-3.5 fill-yellow-400" />{rev.rating}
                    </span>
                    {rev.variant_details && (
                      <span className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded">
                        {rev.variant_details}
                      </span>
                    )}
                    {rev.context && rev.context.primary_use_case !== 'general' && (
                      <span className="text-xs bg-brand-900/40 text-brand-300 px-2 py-0.5 rounded capitalize">
                        {rev.context.primary_use_case.replace(/_/g, ' ')} · {rev.context.usage_intensity} intensity
                      </span>
                    )}
                    <span className="text-xs text-gray-600 ml-auto capitalize">
                      {rev.source_name || 'Curated Dataset'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-300 leading-relaxed">{rev.review_text}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
