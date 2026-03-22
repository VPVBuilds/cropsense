/**
 * ml.js — Pure JavaScript Random Forest Classifier
 * ─────────────────────────────────────────────────
 * No external dependencies. Implements:
 *   - Decision Tree (CART) with Gini impurity
 *   - Random Forest (bagging + feature sampling)
 *   - Probability estimates via vote averaging
 *   - Feature importance scores
 */

"use strict";

// ── Gini impurity ─────────────────────────────────────────────────────────────
function gini(labels) {
  if (!labels.length) return 0;
  const counts = {};
  for (const l of labels) counts[l] = (counts[l] || 0) + 1;
  let imp = 1;
  for (const c of Object.values(counts)) {
    const p = c / labels.length;
    imp -= p * p;
  }
  return imp;
}

// ── Best split for a node ─────────────────────────────────────────────────────
function bestSplit(X, y, featureIndices) {
  let bestGain = -Infinity, bestFeat = -1, bestThresh = null;
  const parentGini = gini(y);
  const n = y.length;

  for (const fi of featureIndices) {
    // collect unique sorted values
    const vals = [...new Set(X.map(r => r[fi]))].sort((a, b) => a - b);
    for (let i = 0; i < vals.length - 1; i++) {
      const thresh = (vals[i] + vals[i + 1]) / 2;
      const left = [], right = [];
      for (let j = 0; j < X.length; j++) {
        (X[j][fi] <= thresh ? left : right).push(y[j]);
      }
      if (!left.length || !right.length) continue;
      const gain = parentGini
        - (left.length / n)  * gini(left)
        - (right.length / n) * gini(right);
      if (gain > bestGain) {
        bestGain = gain; bestFeat = fi; bestThresh = thresh;
      }
    }
  }
  return { gain: bestGain, feat: bestFeat, thresh: bestThresh };
}

// ── Majority vote ─────────────────────────────────────────────────────────────
function majority(labels) {
  const counts = {};
  for (const l of labels) counts[l] = (counts[l] || 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
}

// ── Build one decision tree ───────────────────────────────────────────────────
function buildTree(X, y, featureIndices, maxDepth, minSamples, depth = 0) {
  if (depth >= maxDepth || y.length <= minSamples || new Set(y).size === 1) {
    const counts = {};
    for (const l of y) counts[l] = (counts[l] || 0) + 1;
    return { leaf: true, label: majority(y), probs: counts, total: y.length };
  }

  const { gain, feat, thresh } = bestSplit(X, y, featureIndices);
  if (feat === -1 || gain <= 0) {
    const counts = {};
    for (const l of y) counts[l] = (counts[l] || 0) + 1;
    return { leaf: true, label: majority(y), probs: counts, total: y.length };
  }

  const leftX = [], leftY = [], rightX = [], rightY = [];
  for (let i = 0; i < X.length; i++) {
    if (X[i][feat] <= thresh) { leftX.push(X[i]); leftY.push(y[i]); }
    else                       { rightX.push(X[i]); rightY.push(y[i]); }
  }

  // randomly sample features for children
  const childFeats = sampleFeatures(X[0].length, featureIndices.length);
  return {
    leaf: false, feat, thresh,
    left:  buildTree(leftX,  leftY,  childFeats, maxDepth, minSamples, depth + 1),
    right: buildTree(rightX, rightY, childFeats, maxDepth, minSamples, depth + 1),
  };
}

// ── Predict from one tree ─────────────────────────────────────────────────────
function predictTree(node, row) {
  if (node.leaf) return { label: node.label, probs: node.probs, total: node.total };
  return row[node.feat] <= node.thresh
    ? predictTree(node.left,  row)
    : predictTree(node.right, row);
}

// ── Random feature subset ─────────────────────────────────────────────────────
function sampleFeatures(nFeatures, k) {
  const idx = Array.from({ length: nFeatures }, (_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, k);
}

// ── Bootstrap sample ──────────────────────────────────────────────────────────
function bootstrap(X, y) {
  const n = X.length, bX = [], bY = [];
  for (let i = 0; i < n; i++) {
    const j = Math.floor(Math.random() * n);
    bX.push(X[j]); bY.push(y[j]);
  }
  return { X: bX, y: bY };
}

// ── Random Forest ─────────────────────────────────────────────────────────────
class RandomForest {
  constructor({ nTrees = 80, maxDepth = 12, minSamples = 2, seed = 42 } = {}) {
    this.nTrees     = nTrees;
    this.maxDepth   = maxDepth;
    this.minSamples = minSamples;
    this.trees      = [];
    this.classes    = [];
    this.nFeatures  = 0;
    this.seed       = seed;
    this._rng(seed);
  }

  _rng(seed) {
    // seeded random so training is reproducible
    let s = seed;
    Math.random = () => {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      return (s >>> 0) / 0xffffffff;
    };
  }

  train(X, y) {
    this.classes   = [...new Set(y)].sort();
    this.nFeatures = X[0].length;
    const k        = Math.max(1, Math.round(Math.sqrt(this.nFeatures)));
    this.trees     = [];

    for (let t = 0; t < this.nTrees; t++) {
      const { X: bX, y: bY } = bootstrap(X, y);
      const feats = sampleFeatures(this.nFeatures, k);
      this.trees.push(buildTree(bX, bY, feats, this.maxDepth, this.minSamples));
    }
    return this;
  }

  // returns { label, probabilities: {class: prob, ...} }
  predict(row) {
    const votes = {};
    for (const cls of this.classes) votes[cls] = 0;

    for (const tree of this.trees) {
      const { label } = predictTree(tree, row);
      votes[label] = (votes[label] || 0) + 1;
    }

    const total = this.trees.length;
    const probs = {};
    for (const cls of this.classes) probs[cls] = votes[cls] / total;

    const label = Object.entries(probs).sort((a, b) => b[1] - a[1])[0][0];
    return { label, probabilities: probs };
  }

  // Top-N predictions sorted by probability
  topN(row, n = 3) {
    const { probabilities } = this.predict(row);
    return Object.entries(probabilities)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([label, prob]) => ({ label, prob }));
  }

  // Crude feature importance: mean decrease in node impurity (proxy)
  featureImportance() {
    const imp = new Array(this.nFeatures).fill(0);
    const countSplits = node => {
      if (node.leaf) return;
      imp[node.feat]++;
      countSplits(node.left);
      countSplits(node.right);
    };
    for (const t of this.trees) countSplits(t);
    const sum = imp.reduce((a, b) => a + b, 0) || 1;
    return imp.map(v => v / sum);
  }
}

module.exports = { RandomForest };
// ── Model persistence ─────────────────────────────────────────────────────────
// Save trained model to a JSON file so it never retrains on restart.
const fs   = require("fs");
const path = require("path");

RandomForest.prototype.save = function(filePath) {
  const data = {
    nTrees:     this.nTrees,
    maxDepth:   this.maxDepth,
    minSamples: this.minSamples,
    classes:    this.classes,
    nFeatures:  this.nFeatures,
    trees:      this.trees,
  };
  fs.writeFileSync(filePath, JSON.stringify(data));
};

RandomForest.load = function(filePath) {
  const data  = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const model = new RandomForest({
    nTrees:     data.nTrees,
    maxDepth:   data.maxDepth,
    minSamples: data.minSamples,
  });
  model.classes   = data.classes;
  model.nFeatures = data.nFeatures;
  model.trees     = data.trees;
  return model;
};

RandomForest.exists = function(filePath) {
  return fs.existsSync(filePath);
};
