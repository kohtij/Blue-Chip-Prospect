// How much of a rating gain lands at each rating: getting better is harder the
// better you already are. Kept on its own, with no imports, so tests can load
// it (see utils/rating.js for how it's used).
export const ovrGainFactor = (ovr) =>
  ovr >= 92 ? 0.02
    : ovr >= 88 ? 0.05
      : ovr >= 84 ? 0.10
        : ovr >= 80 ? 0.12
          : ovr >= 75 ? 0.25
            : ovr >= 70 ? 0.60
              : 0.85;
