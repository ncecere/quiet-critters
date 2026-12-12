// Hold a possible sneeze until half a second of calm. Brief gaps in
// conversation stay part of one noisy stretch.
export class Monitor {
  elapsed = 0;
  loud = 0;
  settling = 0;
  blocked = false;
  debt = 0;
  sustained = 0;
  quiet = 0;
  shouldRetreat(limit) {
    return this.sustained >= limit;
  }
  pause() {
    this.resetNoise();
    this.sustained = this.quiet = this.debt = 0;
  }
  update(seconds, aboveGoal, interval, grace) {
    if (aboveGoal) {
      this.sustained += seconds;
      this.quiet = 0;
      this.loud += seconds + this.settling;
      this.settling = 0;
      if (this.loud + this.debt >= grace || this.sustained >= grace)
        this.blocked = true;
      return;
    }
    // A break between words isn't a recovery. Count only actual loud
    // samples toward leaving, and clear that history after sustained calm.
    this.quiet += seconds;
    if (this.quiet >= 1.5) {
      this.sustained = 0;
      if (!this.loud) this.blocked = false;
    }
    const calm = seconds;
    if (this.loud) {
      this.settling += seconds;
      if (this.settling < 0.5) return;
      seconds =
        this.settling + (this.blocked || this.loud >= interval ? 0 : this.loud);
      if (!this.blocked) this.debt += this.loud;
      this.resetNoise();
      this.blocked = this.sustained >= grace;
    }
    // Only calm time replenishes protection against repeated bursts.
    this.debt = Math.max(0, this.debt - calm * 0.25);
    this.elapsed += seconds;
    if (!this.blocked && this.elapsed >= interval) {
      this.elapsed = 0;
      return true;
    }
  }
  resetNoise() {
    this.settling = this.loud = 0;
    this.blocked = false;
  }
}
