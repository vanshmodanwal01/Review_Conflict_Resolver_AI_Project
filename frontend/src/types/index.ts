export interface ProductVariant {
  id: string;
  product_id: string;
  variant_sku?: string;
  cpu?: string;
  ram?: string;
  storage?: string;
  gpu?: string;
  display_spec?: string;
  raw_variant_string?: string;
  created_at: string;
}

export interface Product {
  id: string;
  title: string;
  brand: string;
  category: string;
  model_number?: string;
  image_url?: string;
  specifications: Record<string, unknown>;
  average_rating: number;
  total_reviews: number;
  created_at: string;
  updated_at: string;
  variants?: ProductVariant[];
  available_sources?: string[];
}

export interface ReviewAspect {
  id: string;
  aspect_category: string;
  sentiment: string;
  sentiment_score: number;
  evidence_snippet: string;
}

export interface ReviewContext {
  id: string;
  usage_intensity: string;
  primary_use_case: string;
  environment: string;
  expectation_benchmark?: string;
  certainty: string;
  extracted_attributes: Record<string, unknown>;
}

export interface Review {
  id: string;
  product_id: string;
  source_name?: string;
  variant_details?: string;
  rating: number;
  title?: string;
  review_text: string;
  reviewer_name?: string;
  review_date?: string;
  verified_purchase: boolean;
  language: string;
  created_at: string;
  aspects?: ReviewAspect[];
  context?: ReviewContext;
}

export interface AspectSentimentSummary {
  aspect: string;
  positive_count: number;
  negative_count: number;
  neutral_count: number;
  total_mentions: number;
  net_sentiment_score: number;
  has_conflict: boolean;
}

export interface AnalysisSummary {
  product_id: string;
  product_title: string;
  total_reviews: number;
  average_rating: number;
  rating_distribution: Record<string, number>;
  sentiment_distribution: Record<string, number>;
  aspect_breakdown: AspectSentimentSummary[];
  detected_conflicts_count: number;
  last_analyzed_at?: string;
}

export interface EvidenceItem {
  id: string;
  review_id: string;
  stance: string;
  excerpt: string;
  relevance_weight: number;
  variant_context?: string;
  usage_context?: string;
}

export interface AIExplanation {
  id: string;
  provider: string;
  model_name: string;
  summary: string;
  contributing_factors: string[];
  supporting_evidence_summary?: string;
  opposing_evidence_summary?: string;
  missing_information?: string;
  confidence_score: number;
  contextual_hypotheses: Record<string, unknown>;
}

export interface ConflictGroupSummary {
  conflict_id: string;
  aspect_category: string;
  conflict_score: number;
  positive_review_count: number;
  negative_review_count: number;
  neutral_review_count: number;
  headline?: string;
  status: string;
  has_explanation: boolean;
  confidence_score?: number;
}

export interface ConflictGroupDetail {
  conflict_id: string;
  product_id: string;
  product_title: string;
  aspect_category: string;
  conflict_score: number;
  positive_review_count: number;
  negative_review_count: number;
  neutral_review_count: number;
  headline?: string;
  status: string;
  detected_at: string;
  evidence_items: EvidenceItem[];
  explanation?: AIExplanation;
}

export interface AspectAdvisory {
  aspect: string;
  predicted_experience: string;
  risk_level: string;
  explanation: string;
  conflicting_factors_to_note: string[];
  relevant_evidence_quote?: string;
}

export interface PersonalizedInsight {
  product_id: string;
  product_title: string;
  user_profile_summary: string;
  overall_recommendation_tier: string;
  advisory_summary: string;
  aspect_advisories: AspectAdvisory[];
  confidence_score: number;
  disclaimer: string;
}

export interface AnalysisJob {
  job_id: string;
  product_id: string;
  status: string;
  progress_percent: number;
  total_reviews: number;
  processed_reviews: number;
  detected_conflicts: number;
  error_message?: string;
  started_at?: string;
  completed_at?: string;
}
