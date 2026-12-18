import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, User, Zap, Info, AlertTriangle } from 'lucide-react';
import { getPersonalizedInsights } from '../api/client';
import type { PersonalizedInsight } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';

const USE_CASES = ['office_work', 'content_creation', 'software_development', 'gaming', 'college_study', 'casual'];
const INTENSITIES = ['low', 'medium', 'high'];
const VARIANTS = ['16GB RAM', '32GB RAM', '3.5K OLED', 'FHD+', '8GB RAM', 'RTX 4070'];

export default function PersonalizedInsightsPage() {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();

  const [useCase, setUseCase] = useState('content_creation');
  const [intensity, setIntensity] = useState('high');
  const [variant, setVariant] = useState('');
  const [insight, setInsight] = useState<PersonalizedInsight | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || !useCase) return;
    setLoading(true);
    setError('');
    setInsight(null);
    try {
      const r = await getPersonalizedInsights({
        product_id: productId,
        intended_use_case: useCase,
        usage_intensity: intensity || 'medium',
        target_variant: variant || undefined,
        priority_aspects: ['battery', 'performance', 'thermals_and_noise', 'display'],
      });
      setInsight(r.data);
    } catch {
      setError('Could not load personalized insights. Ensure the backend is running and analysis has been executed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 pt-14">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <button onClick={() => navigate(`/products/${productId}`)} className="flex items-center gap-1 text-gray-500 hover:text-white text-sm mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Product
        </button>

        <div className="flex items-center gap-3 mb-2">
          <User className="w-6 h-6 text-brand-400" />
          <h1 className="text-xl font-bold text-white">Personalized Insights</h1>
        </div>
        <p className="text-gray-500 text-sm mb-8">
          Tell us your use case and we'll evaluate detected product conflicts specifically for your profile.
        </p>

        <form onSubmit={handleSubmit} className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Your primary use case *</label>
            <div className="flex flex-wrap gap-2">
              {USE_CASES.map(uc => (
                <button
                  type="button"
                  key={uc}
                  onClick={() => setUseCase(uc)}
                  className={`px-3 py-1.5 rounded-lg text-sm capitalize transition-colors border ${
                    useCase === uc
                      ? 'bg-brand-700 border-brand-500 text-white'
                      : 'border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white'
                  }`}
                >
                  {uc.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">Usage intensity</label>
            <div className="flex gap-2">
              {INTENSITIES.map(i => (
                <button
                  type="button"
                  key={i}
                  onClick={() => setIntensity(i)}
                  className={`flex-1 py-2 rounded-lg text-sm capitalize transition-colors border ${
                    intensity === i
                      ? 'bg-brand-700 border-brand-500 text-white'
                      : 'border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white'
                  }`}
                >
                  {i}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Specific variant <span className="text-gray-600 font-normal">(optional)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {VARIANTS.map(v => (
                <button
                  type="button"
                  key={v}
                  onClick={() => setVariant(variant === v ? '' : v)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors border ${
                    variant === v
                      ? 'bg-brand-700 border-brand-500 text-white'
                      : 'border-gray-700 text-gray-400 hover:border-gray-500 hover:text-white'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!useCase || loading}
            className="w-full py-3 bg-brand-600 hover:bg-brand-500 disabled:opacity-40 text-white rounded-xl font-medium transition-colors flex items-center justify-center gap-2"
          >
            {loading ? <LoadingSpinner size="sm" /> : <Zap className="w-4 h-4" />}
            {loading ? 'Analyzing…' : 'Get Personalized Insights'}
          </button>
        </form>

        {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

        {insight && (
          <div className="space-y-5">
            {/* Recommendation */}
            <div className="bg-brand-900/20 border border-brand-800 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <Zap className="w-4 h-4 text-brand-400" />
                <h2 className="font-semibold text-brand-300 text-sm capitalize">
                  {insight.overall_recommendation_tier.replace(/_/g, ' ')}
                </h2>
                <span className="ml-auto text-xs text-gray-500">
                  Confidence: {(insight.confidence_score * 100).toFixed(0)}%
                </span>
              </div>
              <p className="text-xs text-gray-400 mb-2">{insight.user_profile_summary}</p>
              <p className="text-gray-200 text-sm leading-relaxed">{insight.advisory_summary}</p>
            </div>

            {/* Aspect Advisories */}
            {insight.aspect_advisories?.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                  Aspect Advisories
                </h2>
                <div className="space-y-3">
                  {insight.aspect_advisories.map((adv, idx) => (
                    <div key={idx} className="bg-gray-900 border border-gray-800 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertTriangle className="w-4 h-4 text-orange-400" />
                        <span className="text-sm font-medium text-white capitalize">
                          {adv.aspect.replace(/_/g, ' ')}
                        </span>
                        <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-gray-800 text-gray-300 capitalize">
                          Risk: {adv.risk_level} · {adv.predicted_experience}
                        </span>
                      </div>
                      <p className="text-sm text-gray-300 leading-relaxed">{adv.explanation}</p>
                      {adv.relevant_evidence_quote && (
                        <p className="text-xs text-gray-400 italic mt-2 border-l-2 border-gray-700 pl-2">
                          "{adv.relevant_evidence_quote}"
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-start gap-2 text-xs text-gray-500 bg-gray-900 border border-gray-800 rounded-xl p-4">
              <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{insight.disclaimer}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
