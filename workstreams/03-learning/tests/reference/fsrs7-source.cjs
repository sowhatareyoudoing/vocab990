/* MIT, Open Spaced Repetition; see LICENSE.upstream. Source-derived FSRS-7 core from 40d46835e2b96d1e92c097d5f21342ff56605f26. Mechanical TS erasure; default rounding; Error substitution; NOT npm package or official scheduler. */


function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function roundTo(num, decimals) {
  if (false) {
    return num
  }

  const factor = 10 ** decimals
  return Math.round(num * factor) / factor
}




const INIT_S_MAX = 100.0

const FSRS7_MODEL_BOUNDS = Object.freeze({
  sMin: 0.0001,
  sMax: 36500,
  stabilityFastMin: 0.0001,
  stabilityFastMax: 36500,
  dMin: 1,
  dMax: 10,
})

const { sMin, dMin, dMax } = FSRS7_MODEL_BOUNDS

// fsrs-rs parameter_clipper_v7.rs. Cross-parameter bounds are enforced by the clipper.
/** Fresh box bounds in weight-index order; the clipper also enforces cross-parameter constraints. */

// fsrs-rs c9562d6: inference_v7.rs (also srs-benchmark FSRS7.init_w).
const FSRS7_DEFAULT_WEIGHTS = Object.freeze([
  0.1104, 2.2395, 3.9221, 11.7841, 6.1686, 0.6457, 3.6807, 1.9795, 0, 1.3826,
  0.7024, 0.5999, 0.8146, 0.6398, 1, 1.3207, 0.6707, 3.8668, 0.4416, 0.0934,
  1.8631, 0.6162, 1.0869, 0.1567, 0.0801, 0.2421, 0.9464, 0.1433, 0.7145, 0,
  0.5667, 0.3734, 0.5333, 0.3048,
])

const MIN_T = 1 / 86400
const LOG_MIN_T = Math.log(MIN_T)
const DR_MIN = 0.0001
const DR_MAX = 0.9999

const Rating = Object.freeze({
  Manual: 0,
  Again: 1,
  Hard: 2,
  Good: 3,
  Easy: 4,
})
const FSRSValidationError=Error;




function prepare_fast(w, s) {
  const decay = -clamp(w[23] * Math.pow(s, w[33] - 0.3), 0.01, 0.95)
  const factor = Math.exp(Math.min(Math.log(w[25]) / decay, 60)) - 1
  const scale = factor / s
  return { decay, scale }
}

function fast_component(t, params) {
  // Negative elapsed time would drive `base` below zero and make Math.pow return NaN.
  const days = Math.max(t, 0)
  const { decay, scale } = params
  const base = 1 + scale * days
  return {
    recall: Math.pow(base, decay),
    derivative: decay * Math.pow(base, decay - 1) * scale,
  }
}

/** Clamp the state and prepare time-independent values once per curve or interval solve. */
function prepare_curve(
  w,
  state,
  bounds
) {
  const { sMin, sMax, stabilityFastMin, stabilityFastMax, dMin, dMax } = bounds
  const s = clamp(state.stability, sMin, sMax)
  const sFast = clamp(state.stabilityFast, stabilityFastMin, stabilityFastMax)
  const d = clamp(state.difficulty, dMin, dMax)
  const fast = prepare_fast(w, sFast)
  const decay = -clamp(w[24], 0.01, 0.95)
  const scale =
    ((Math.pow(w[26], 1 / decay) - 1) * Math.exp((d - 5) * (w[32] - 0.3))) / s
  const weight1 = w[27] * Math.pow(sFast, -w[29])
  const weight2 = w[28] * Math.pow(s, w[30]) * Math.exp((d - 5) * (w[31] - 0.5))
  const total = weight1 + weight2
  return { fast, decay, scale, weight1, weight2, total }
}

function compute_curve(t, params) {
  const { decay, scale, weight1, weight2, total } = params
  const days = Math.max(t, 0)
  const fast = fast_component(days, params.fast)
  const base = 1 + scale * days
  const slow = Math.pow(base, decay)
  const derivative = decay * Math.pow(base, decay - 1) * scale
  return {
    retrievability:
      ((weight1 * fast.recall + weight2 * slow) / total) * (1 - 2e-5) + 1e-5,
    derivative:
      ((weight1 * fast.derivative + weight2 * derivative) / total) * (1 - 2e-5),
    fast: fast.recall,
    slow,
    fastWeight: weight1,
    slowWeight: weight2,
    total,
  }
}

/**
 * Evaluate the FSRS-7 dual-trace curve using the standard model bounds.
 * Does not validate weights; callers must supply valid FSRS-7 weights.
 */
function curve(
  weights,
  elapsedDays,
  state
) {
  return compute_curve(
    elapsedDays,
    prepare_curve(weights, state, FSRS7_MODEL_BOUNDS)
  )
}

/** Dual-trace FSRS-7, ported from fsrs-rs model_v7.rs. Times are fractional days; callers validate inputs. */
class FSRS7Algorithm {
  logSMax

  constructor(
    weights,
    bounds
  ) {
    this.weights = weights
    this.bounds = bounds
    if (
      !Array.isArray(weights) ||
      weights.length !== 34 ||
      !weights.every(Number.isFinite)
    ) {
      throw new FSRSValidationError(
        'FSRS7Algorithm requires exactly 34 finite weights'
      )
    }
    this.logSMax = Math.log(bounds.sMax)
  }

  init_stability(grade) {
    return clamp(this.weights[grade - 1], this.bounds.sMin, this.bounds.sMax)
  }

  init_difficulty(grade) {
    const w = this.weights
    const d = w[4] - Math.exp(w[5] * (grade - 1)) + 1
    return d
  }

  /**
   * Retrievability and its elapsed-day derivative, plus the raw trace recalls
   * and the unnormalised weights mixing them.
   */
  curve(t, state) {
    return compute_curve(t, prepare_curve(this.weights, state, this.bounds))
  }

  /** Raw fractional days for retention in (0,1); rates >= 0.9999 yield zero. */
  next_interval(state, desiredRetention) {
    const { sMin, sMax, stabilityFastMin, stabilityFastMax } = this.bounds
    if (
      !Number.isFinite(desiredRetention) ||
      desiredRetention <= 0 ||
      desiredRetention >= 1
    ) {
      throw new FSRSValidationError(
        'Desired retention rate should be in the range (0,1)'
      )
    }
    const target = clamp(desiredRetention, DR_MIN, DR_MAX)
    if (target >= DR_MAX) return 0

    const s = clamp(state.stability, sMin, sMax)
    const sFast = clamp(state.stabilityFast, stabilityFastMin, stabilityFastMax)
    const maxStability = Math.max(s, sFast)
    const params = prepare_curve(this.weights, state, this.bounds)
    let logT = Math.log(maxStability)
    for (let i = 0; i < 7; i++) {
      logT = clamp(logT, LOG_MIN_T, this.logSMax)
      const t = clamp(Math.exp(logT), MIN_T, sMax)
      const { retrievability, derivative } = compute_curve(t, params)
      logT -= clamp(
        (retrievability - target) / Math.min(derivative * t, -1e-12),
        -4,
        4
      )
      if (!Number.isFinite(logT)) break
    }
    const interval = clamp(Math.exp(logT), 0, sMax)
    if (
      Math.abs(compute_curve(interval, params).retrievability - target) <= 1e-3
    )
      return interval

    // Rust's scalar inference fallback handles saturated or unconverged Newton steps.
    let low = 0
    let high = Math.min(Math.max(maxStability, 1), sMax)
    while (compute_curve(high, params).retrievability > target && high < sMax) {
      high = Math.min(high * 2, sMax)
    }
    for (let i = 0; i < 50; i++) {
      const mid = (low + high) / 2
      if (compute_curve(mid, params).retrievability > target) low = mid
      else high = mid
    }
    return (low + high) / 2
  }

  next_stability(
    s,
    d,
    r,
    grade,
    start
  ) {
    const w = this.weights
    const fail =
      w[start + 3] *
      (Math.pow(s + 1, w[start + 4]) - 1) *
      Math.exp((1 - r) * w[start + 5])
    const pls = Math.min(s, fail)
    if (grade === Rating.Again) return pls
    const hardPenalty = grade === Rating.Hard ? w[start + 6] : 1
    const easyBonus = grade === Rating.Easy ? w[start + 7] : 1
    const increase =
      Math.exp(w[start] - 1.5) *
        (11 - d) *
        Math.pow(s, -w[start + 1]) *
        (Math.exp((1 - r) * w[start + 2]) - 1) *
        hardPenalty *
        easyBonus +
      1
    return Math.max(pls, s * increase)
  }

  next_state(
    memoryState,
    elapsedDays,
    rating,
    retrievability
  ) {
    const { sMin, sMax, stabilityFastMin, stabilityFastMax, dMin, dMax } =
      this.bounds
    if (
      !Number.isSafeInteger(rating) ||
      rating < Rating.Manual ||
      rating > Rating.Easy
    ) {
      throw new FSRSValidationError(`Invalid grade "${rating}"`)
    }
    const state =
      memoryState === null
        ? { stability: 0, stabilityFast: 0, difficulty: 0 }
        : memoryState
    if (rating === Rating.Manual) {
      return {
        stability: state.stability,
        stabilityFast: state.stabilityFast,
        difficulty: state.difficulty,
      }
    }
    const grade = rating
    if (
      state.stability === 0 &&
      state.stabilityFast === 0 &&
      state.difficulty === 0
    ) {
      const stability = this.init_stability(grade)
      return {
        stability: clamp(roundTo(stability, 8), sMin, sMax),
        stabilityFast: clamp(
          roundTo(stability * 0.8, 8),
          stabilityFastMin,
          stabilityFastMax
        ),
        difficulty: clamp(roundTo(this.init_difficulty(grade), 8), dMin, dMax),
      }
    }
    if (state.stability <= 0 || state.stabilityFast <= 0) {
      throw new FSRSValidationError(
        'Invalid FSRS7 memory state: both stabilities must be positive'
      )
    }
    if (
      retrievability !== undefined &&
      (!Number.isFinite(retrievability) ||
        retrievability <= 0 ||
        retrievability >= 1)
    ) {
      throw new FSRSValidationError(
        'Retrievability should be in the range (0,1)'
      )
    }
    const s = clamp(state.stability, sMin, sMax)
    const sFast = clamp(state.stabilityFast, stabilityFastMin, stabilityFastMax)
    const d = clamp(state.difficulty, dMin, dMax)
    const r =
      retrievability ??
      compute_curve(
        elapsedDays,
        prepare_curve(this.weights, state, this.bounds)
      ).retrievability
    const stability = this.next_stability(s, d, r, grade, 7)
    let stabilityFast = this.next_stability(
      sFast,
      d,
      fast_component(elapsedDays, prepare_fast(this.weights, sFast)).recall,
      grade,
      15
    )
    if (grade === Rating.Again)
      stabilityFast = Math.min(stabilityFast, stability * 0.8)
    let deltaD = -this.weights[6] * (grade - 3)
    if (grade === Rating.Again) deltaD *= r + 0.1
    const difficulty =
      0.01 * this.init_difficulty(Rating.Easy) +
      0.99 * (d + ((10 - d) * deltaD) / 9)
    return {
      stability: clamp(roundTo(stability, 8), sMin, sMax),
      stabilityFast: clamp(
        roundTo(stabilityFast, 8),
        stabilityFastMin,
        stabilityFastMax
      ),
      difficulty: clamp(roundTo(difficulty, 8), dMin, dMax),
    }
  }
}

module.exports={FSRS7Algorithm,FSRS7_DEFAULT_WEIGHTS,FSRS7_MODEL_BOUNDS};
