import axios from 'axios';
import type {
  Product,
  Review,
  AnalysisJob,
  AnalysisSummary,
  ConflictGroupSummary,
  ConflictGroupDetail,
  PersonalizedInsight,
} from '../types';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
  headers: { 'Content-Type': 'application/json' },
});

// ---- Products ----
export const searchProducts = (query: string, category = 'laptops', limit = 10) =>
  api.post<Product[]>('/products/search', { query, category, limit });

export const getProduct = (productId: string) =>
  api.get<Product>(`/products/${productId}`);

export const listProducts = (limit = 50, category = 'laptops') =>
  api.get<Product[]>('/products', { params: { category, limit } });

// ---- Reviews ----
export const getProductReviews = (productId: string, limit = 50, offset = 0) =>
  api.get<Review[]>(`/reviews/${productId}`, { params: { limit, offset } });

// ---- Analysis ----
export const triggerAnalysis = (productId: string, forceRefresh = false) =>
  api.post<AnalysisJob>(`/analysis/${productId}`, { force_refresh: forceRefresh });

export const getAnalysisJob = (jobId: string) =>
  api.get<AnalysisJob>(`/analysis/job/${jobId}`);

export const getAnalysisSummary = (productId: string) =>
  api.get<AnalysisSummary>(`/analysis/summary/${productId}`);

// ---- Conflicts ----
export const getConflicts = (productId: string) =>
  api.get<ConflictGroupSummary[]>(`/conflicts/${productId}`);

export const getConflictDetail = (conflictId: string) =>
  api.get<ConflictGroupDetail>(`/conflicts/details/${conflictId}`);

// ---- Insights ----
export const getPersonalizedInsights = (payload: {
  product_id: string;
  target_variant?: string;
  intended_use_case: string;
  usage_intensity?: string;
  environment?: string;
  priority_aspects?: string[];
}) => api.post<PersonalizedInsight>('/insights/personalized', payload);
