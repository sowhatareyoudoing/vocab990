/* Source-derived reference only. Upstream ts-fsrs commit 40d46835e2b96d1e92c097d5f21342ff56605f26. MIT; see LICENSE.upstream. Mechanical TypeScript erasure/import wiring, default rounding enabled; validation error constructor replaced with Error; not npm bundle or full scheduler. */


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




const FSRS6_DECAY = 0.1542
const FSRS6_W17_W18_CEILING = 2.0
const INIT_S_MAX = 100.0

const FSRS6_MODEL_BOUNDS = Object.freeze({
  sMin: 0.001,
  sMax: 36500.0,
  dMin: 1.0,
  dMax: 10.0,
})

const FSRS6_DEFAULT_WEIGHTS = Object.freeze([
  0.212,
  1.2931,
  2.3065,
  8.2956,
  6.4133,
  0.8334,
  3.0194,
  0.001,
  1.8722,
  0.1666,
  0.796,
  1.4835,
  0.0614,
  0.2629,
  1.6483,
  0.6014,
  1.8729,
  0.5425,
  0.0912,
  0.0658,
  FSRS6_DECAY,
])


const Rating = Object.freeze({
  Manual: 0,
  Again: 1,
  Hard: 2,
  Good: 3,
  Easy: 4,
})
const FSRSValidationError=Error;






const computeDecayFactor = (
  decayOrParams
) => {
  const decay =
    typeof decayOrParams === 'number' ? -decayOrParams : -decayOrParams[20]
  const factor = Math.exp(Math.pow(decay, -1) * Math.log(0.9)) - 1.0
  return { decay, factor: roundTo(factor, 8) }
}

function forgetting_curve(
  decayOrParams,
  elapsed_days,
  stability
) {
  const { decay, factor } = computeDecayFactor(decayOrParams)
  return roundTo(Math.pow(1 + (factor * elapsed_days) / stability, decay), 8)
}

/**
 * @see https://github.com/open-spaced-repetition/awesome-fsrs/wiki/The-Algorithm#fsrs-6
 */
class FSRS6Algorithm {
  decayWeight = Number.NaN
  decay = 0
  factor = 0

  forgetting_curve

  constructor(
    weights,
    enableShortTerm,
    bounds
  ) {
    this.weights = weights
    this.enableShortTerm = enableShortTerm
    this.bounds = bounds
    if (!Array.isArray(weights) || weights.length !== 21) {
      throw new FSRSValidationError(
        `FSRS6Algorithm requires exactly 21 weights, but received ${weights?.length}`
      )
    }
    this.forgetting_curve = (elapsed_days, stability) => {
      const { decay, factor } = this.getDecayFactor()
      return roundTo(
        Math.pow(1 + (factor * elapsed_days) / stability, decay),
        8
      )
    }
  }

  getDecayFactor() {
    const decayWeight = this.weights[20]
    if (decayWeight !== this.decayWeight) {
      const { decay, factor } = computeDecayFactor(decayWeight)
      this.decayWeight = decayWeight
      this.decay = decay
      this.factor = factor
    }

    return {
      decay: this.decay,
      factor: this.factor,
    }
  }

  init_stability(g) {
    return clamp(this.weights[g - 1], this.bounds.sMin, this.bounds.sMax)
  }

  init_difficulty(g) {
    const w = this.weights
    const d = w[4] - Math.exp((g - 1) * w[5]) + 1
    return roundTo(d, 8)
  }

  next_interval(s, desired_retention) {
    if (
      !Number.isFinite(desired_retention) ||
      desired_retention <= 0 ||
      desired_retention > 1
    ) {
      throw new FSRSValidationError(
        'Desired retention rate should be in the range (0,1]'
      )
    }
    const { decay, factor } = this.getDecayFactor()
    return Math.max(
      Math.round((s / factor) * (Math.pow(desired_retention, 1 / decay) - 1)),
      1
    )
  }

  /**
   * @see https://github.com/open-spaced-repetition/fsrs4anki/issues/697
   */
  linear_damping(delta_d, old_d) {
    return roundTo((delta_d * (10 - old_d)) / 9, 8)
  }

  next_difficulty(d, g) {
    const delta_d = -this.weights[6] * (g - 3)
    const next_d = d + this.linear_damping(delta_d, d)
    return clamp(
      this.mean_reversion(this.init_difficulty(Rating.Easy), next_d),
      1,
      10
    )
  }

  mean_reversion(init, current) {
    const w = this.weights
    return roundTo(w[7] * init + (1 - w[7]) * current, 8)
  }

  next_recall_stability(d, s, r, g) {
    const w = this.weights
    const hard_penalty = Rating.Hard === g ? w[15] : 1
    const easy_bound = Rating.Easy === g ? w[16] : 1
    return roundTo(
      clamp(
        s *
          (1 +
            Math.exp(w[8]) *
              (11 - d) *
              Math.pow(s, -w[9]) *
              (Math.exp((1 - r) * w[10]) - 1) *
              hard_penalty *
              easy_bound),
        this.bounds.sMin,
        this.bounds.sMax
      ),
      8
    )
  }

  next_forget_stability(d, s, r) {
    const w = this.weights
    return roundTo(
      clamp(
        w[11] *
          Math.pow(d, -w[12]) *
          (Math.pow(s + 1, w[13]) - 1) *
          Math.exp((1 - r) * w[14]),
        this.bounds.sMin,
        this.bounds.sMax
      ),
      8
    )
  }

  next_short_term_stability(s, g) {
    const w = this.weights
    const sinc = Math.pow(s, -w[19]) * Math.exp(w[17] * (g - 3 + w[18]))

    const maskedSinc = g >= Rating.Hard ? Math.max(sinc, 1.0) : sinc
    return roundTo(clamp(s * maskedSinc, this.bounds.sMin, this.bounds.sMax), 8)
  }

  next_state(
    memory_state,
    t,
    g,
    r
  ) {
    const { difficulty: d, stability: s } = memory_state ?? {
      difficulty: 0,
      stability: 0,
    }
    if (t < 0) {
      throw new FSRSValidationError(`Invalid delta_t "${t}"`)
    }
    if (g < 0 || g > 4) {
      throw new FSRSValidationError(`Invalid grade "${g}"`)
    }
    if (g === Rating.Manual) {
      return {
        difficulty: d,
        stability: s,
      }
    }
    const grade = g
    if (d === 0 && s === 0) {
      return {
        difficulty: clamp(this.init_difficulty(grade), 1, 10),
        stability: this.init_stability(grade),
      }
    }
    if (d < 1 || s < this.bounds.sMin) {
      throw new FSRSValidationError(
        `Invalid memory state { difficulty: ${d}, stability: ${s} }`
      )
    }
    const w = this.weights
    r = typeof r === 'number' ? r : this.forgetting_curve(t, s)
    let new_s
    if (t === 0 && this.enableShortTerm) {
      new_s = this.next_short_term_stability(s, grade)
    } else if (g === 1) {
      const s_after_fail = this.next_forget_stability(d, s, r)
      let [w_17, w_18] = [0, 0]
      if (this.enableShortTerm) {
        w_17 = w[17]
        w_18 = w[18]
      }
      const next_s_min = s / Math.exp(w_17 * w_18)
      new_s = clamp(roundTo(next_s_min, 8), this.bounds.sMin, s_after_fail)
    } else {
      new_s = this.next_recall_stability(d, s, r, grade)
    }

    const new_d = this.next_difficulty(d, grade)
    return { difficulty: new_d, stability: new_s }
  }
}

module.exports={FSRS6Algorithm,FSRS6_DEFAULT_WEIGHTS,FSRS6_MODEL_BOUNDS,Rating};
