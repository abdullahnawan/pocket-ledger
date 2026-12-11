import model from '@/ml/models/categorizer.json';

export type CategorizerModel = {
  version: number;
  ngram_range: [number, number];
  amount_edges: number[];
  classes: string[];
  vocabulary: Record<string, number>;
  idf: number[];
  coef: number[][];
  intercept: number[];
};

export type CategorySuggestion = {
  category: string;
  confidence: number;
  probabilities: Record<string, number>;
};

const payload = model as unknown as CategorizerModel;

export function amountBucketIndex(
  amountCents: number,
  edges: number[] = payload.amount_edges,
): number {
  const value = Math.abs(Math.trunc(amountCents));
  for (let i = 0; i < edges.length - 1; i += 1) {
    if (value >= edges[i] && value < edges[i + 1]) {
      return i;
    }
  }
  return edges.length - 2;
}

/** Match sklearn TfidfVectorizer(analyzer='char_wb'). */
export function charWbNgrams(
  text: string,
  ngramRange: [number, number] = payload.ngram_range,
): string[] {
  const [lo, hi] = ngramRange;
  const grams: string[] = [];
  for (const word of text.toLowerCase().split(/\s+/).filter(Boolean)) {
    const padded = ` ${word} `;
    for (let n = lo; n <= hi; n += 1) {
      if (padded.length < n) continue;
      for (let i = 0; i <= padded.length - n; i += 1) {
        grams.push(padded.slice(i, i + n));
      }
    }
  }
  return grams;
}

function tfidfVector(text: string, modelPayload: CategorizerModel = payload): number[] {
  const counts = new Map<number, number>();
  for (const gram of charWbNgrams(text, modelPayload.ngram_range)) {
    const idx = modelPayload.vocabulary[gram];
    if (idx === undefined) continue;
    counts.set(idx, (counts.get(idx) ?? 0) + 1);
  }
  const values = modelPayload.idf.map((idf, idx) => (counts.get(idx) ?? 0) * idf);
  const norm = Math.sqrt(values.reduce((sum, v) => sum + v * v, 0));
  if (norm > 0) {
    for (let i = 0; i < values.length; i += 1) {
      values[i] /= norm;
    }
  }
  return values;
}

export function featureVector(
  merchantClean: string,
  amountCents: number,
  modelPayload: CategorizerModel = payload,
): number[] {
  const textVec = tfidfVector(merchantClean, modelPayload);
  const amountVec = new Array(modelPayload.amount_edges.length - 1).fill(0);
  amountVec[amountBucketIndex(amountCents, modelPayload.amount_edges)] = 1;
  return textVec.concat(amountVec);
}

export function predictCategoryProba(
  merchantClean: string,
  amountCents: number,
  modelPayload: CategorizerModel = payload,
): number[] {
  const x = featureVector(merchantClean, amountCents, modelPayload);
  const logits = modelPayload.coef.map(
    (row, c) => modelPayload.intercept[c] + row.reduce((sum, w, j) => sum + w * x[j], 0),
  );
  const peak = Math.max(...logits);
  const exps = logits.map((v) => Math.exp(v - peak));
  const total = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / total);
}

export function suggestCategory(
  merchantClean: string,
  amountCents: number,
  modelPayload: CategorizerModel = payload,
): CategorySuggestion {
  const probs = predictCategoryProba(merchantClean, amountCents, modelPayload);
  let best = 0;
  for (let i = 1; i < probs.length; i += 1) {
    if (probs[i] > probs[best]) best = i;
  }
  const probabilities: Record<string, number> = {};
  modelPayload.classes.forEach((label, i) => {
    probabilities[label] = probs[i];
  });
  return {
    category: modelPayload.classes[best],
    confidence: probs[best],
    probabilities,
  };
}

export function getCategorizerModel(): CategorizerModel {
  return payload;
}
